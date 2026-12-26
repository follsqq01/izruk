import os, re, sys, json, sqlite3, time, io, secrets, threading
from collections import deque
from pathlib import Path
from flask import Flask, request, send_from_directory, abort
from PIL import Image, ImageOps

os.umask(0o077)
ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv("IZRUK_DATA",ROOT/"private")).resolve()
if DATA.is_relative_to(ROOT/"public"):
    raise RuntimeError("Выберите закрытую папку")
DATA.mkdir(mode=0o700,parents=True,exist_ok=True)
app = Flask(__name__,static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=50*1024**2,MAX_FORM_PARTS=240)
port=int(os.getenv("PORT","8731"))
recent=deque()
lock=threading.Lock()

def db():
    con=sqlite3.connect(DATA/"archive.db",timeout=10)
    con.execute("PRAGMA foreign_keys=ON")
    return con

with db() as c:
    c.executescript("""
    CREATE TABLE IF NOT EXISTS applications(id TEXT PRIMARY KEY, created DEFAULT CURRENT_TIMESTAMP,
    first TEXT,last TEXT,method TEXT,contact TEXT,status DEFAULT 'Новая заявка',consent INTEGER);
    CREATE TABLE IF NOT EXISTS books(id INTEGER PRIMARY KEY, application TEXT REFERENCES applications ON DELETE CASCADE,
    title TEXT,author TEXT,condition TEXT,note TEXT,story TEXT,expected_price TEXT);
    CREATE TABLE IF NOT EXISTS photos(id INTEGER PRIMARY KEY,book INTEGER REFERENCES books ON DELETE CASCADE,image BLOB);
    CREATE TABLE IF NOT EXISTS subscriptions(email TEXT PRIMARY KEY COLLATE NOCASE,created DEFAULT CURRENT_TIMESTAMP,consent INTEGER);
    """)
    # Keep existing archives usable; old applications have no price preference.
    if 'expected_price' not in {row[1] for row in c.execute('PRAGMA table_info(books)')}:
        c.execute('ALTER TABLE books ADD COLUMN expected_price TEXT')
c.close()

@app.before_request
def guard():
    if request.host not in (f'127.0.0.1:{port}',f'localhost:{port}'):
        abort(403)
    if request.method=='POST':
        if request.headers.get('Origin')!='http://'+request.host:
            abort(403)
        with lock:
            now=time.monotonic()
            while recent and recent[0]<now-60: recent.popleft()
            if len(recent)>=12: abort(429)
            recent.append(now)
        if request.form.get('website') or request.form.get('consent')!='on':
            abort(400)

@app.after_request
def headers(r):
    r.headers['X-Content-Type-Options']='nosniff'
    r.headers['Content-Security-Policy']="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"
    return r

@app.get('/')
@app.get('/<path:path>')
def static_file(path='index.html'):
    return send_from_directory(ROOT/'public','submit.html' if path=='submit' else path)

@app.errorhandler(400)
@app.errorhandler(413)
@app.errorhandler(429)
def invalid(e):
    return {'error':{400:'Проверьте поля и формат фотографий.',413:'Размер файлов превышает лимит.',429:'Слишком много попыток. Попробуйте через минуту.'}[e.code]},e.code

def checked(value,limit,required=True):
    value=value.strip()
    if len(value)>limit or (required and not value) or '\x00' in value: abort(400)
    return value

patterns={'Telegram':r'@?[a-zA-Z][a-zA-Z0-9_]{4,31}','Instagram':r'@?[a-zA-Z0-9._]{1,30}','Email':r'[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+'}
@app.post('/api/news')
def news():
    address=checked(request.form['email'],200)
    if not re.fullmatch(patterns['Email'],address): abort(400)
    with db() as con:
        con.execute('INSERT OR IGNORE INTO subscriptions(email,consent) VALUES(?,1)',(address,))
    return {'saved':True}

def photo(raw):
    try:
        with Image.open(io.BytesIO(raw),formats=['JPEG','PNG','WEBP']) as im:
            if im.width*im.height>26000000: abort(400)
            im.thumbnail((2200,2200))
            out=io.BytesIO()
            ImageOps.exif_transpose(im).convert('RGB').save(out,'JPEG',quality=90)
            return out.getvalue()
    except Exception:
        abort(400)

PRICE_RANGES = {'Безвозмездно (бесплатно)', '100–200 ₽', '200–300 ₽', '300–500 ₽', '500–700 ₽', '700–1000 ₽', '1000 ₽ и выше'}

@app.post('/api/apply')
def apply():
    f=request.form
    first,last,method,contact=[checked(f[k],lim) for k,lim in zip(('first','last','method','contact'),(80,80,20,200))]
    if method not in patterns or not re.fullmatch(patterns[method],contact): abort(400)
    cols=[f.getlist(k) for k in ('title','author','condition','note','story')]
    n=len(cols[0])
    if not 1<=n<=20 or any(len(col)!=n for col in cols): abort(400)
    # Earlier versions of the form omit this optional field entirely.
    prices = f.getlist('expected_price') if 'expected_price' in f else [''] * n
    if len(prices) != n or any(v and v not in PRICE_RANGES for v in prices):
        abort(400)
    if set(request.files)-{f'photo{i}' for i in range(n)}: abort(400)
    items=[]
    total=0
    for i,values in enumerate(zip(*cols)):
        row=[checked(v,m,j in (0,2)) for j,(v,m) in enumerate(zip(values,(240,160,80,500,3000)))]
        if row[2] not in ('Как новая','Хорошее','Есть заметные следы использования','Есть повреждения'): abort(400)
        pictures=request.files.getlist(f'photo{i}')
        if len(pictures)>5: abort(400)
        images=[]
        for file in pictures:
            raw=file.read(8388609)
            total+=len(raw)
            if len(raw)>8388608 or total>48*1048576: abort(413)
            images.append(photo(raw))
        items.append(([*row, prices[i] or None], images))
    key=secrets.token_hex(5).upper()
    with db() as con:
        con.execute('INSERT INTO applications(id,first,last,method,contact,consent) VALUES(?,?,?,?,?,1)',(key,first,last,method,contact))
        for row,images in items:
            bid=con.execute('INSERT INTO books(application,title,author,condition,note,story,expected_price) VALUES(?,?,?,?,?,?,?)',(key,*row)).lastrowid
            con.executemany('INSERT INTO photos(book,image) VALUES(?,?)',[(bid,img) for img in images])
    return {'id':key},201

if __name__=='__main__':
    if 'archive' in sys.argv:
        with db() as con:
            con.row_factory=sqlite3.Row
            for table in ('applications','books','subscriptions'):
                for row in con.execute('SELECT * FROM '+table):
                    print(json.dumps(dict(row),ensure_ascii=False))
            for row in con.execute('SELECT * FROM photos'):
                path=DATA/f"book-{row['book']}-{row['id']}.jpg"
                path.write_bytes(row['image'])
                print(path)
    else:
        from waitress import serve
        print(f'http://127.0.0.1:{port}',flush=True)
        serve(app,host='127.0.0.1',port=port,max_request_body_size=51*1024**2)
