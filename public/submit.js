const form=document.querySelector('#request'),list=document.querySelector('#items'),add=form.querySelector('.add'),send=form.querySelector('[type=submit]'),bar=form.querySelector('progress'),error=form.querySelector('[role=alert]')
function number(){
 Array.from(list.children).forEach((row,i)=>{
  row.querySelector('legend').textContent='Книга № '+String(i+1).padStart(2,'0')
  row.querySelector('.remove').hidden=list.childElementCount===1
 })
 add.hidden=list.childElementCount>=20
}
function insert(){
 const row=document.querySelector('template').content.firstElementChild.cloneNode(true)
 list.append(row)
 number()
 const zone=row.querySelector('.drop'),pick=zone.querySelector('input'),photos=row.querySelector('.photos'),alert=row.querySelector('[role=alert]')
 row.files=new Map()
 row.querySelector('.remove').onclick=()=>{row.files.forEach((v,k)=>URL.revokeObjectURL(k));row.remove();number();add.focus()}
 function attach(files){
  alert.textContent=''
  for(const file of files){
   if(row.files.size>=5){alert.textContent='Уже добавлено 5 фото.';break}
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8388608){alert.textContent='Выберите JPG, PNG или WebP до 8 МБ.';continue}
   const url=URL.createObjectURL(file),img=new Image(),b=document.createElement('button')
   row.files.set(url,file)
   b.type='button';b.setAttribute('aria-label','Удалить фото '+file.name)
   b.onclick=()=>{URL.revokeObjectURL(url);row.files.delete(url);b.remove()}
   img.onerror=()=>{b.click();alert.textContent='Не удалось прочитать изображение.'}
   img.alt='';img.src=url;b.append(img,'×');photos.append(b)
  }
 }
 zone.querySelector('button').onclick=()=>pick.click()
 pick.onchange=()=>{attach(pick.files);pick.value=''}
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')}
 zone.ondragleave=()=>zone.classList.remove('over')
 zone.ondrop=e=>{e.preventDefault();zone.ondragleave();attach(e.dataTransfer.files)}
 if(list.childElementCount>1)row.querySelector('input').focus()
}
add.onclick=insert
insert()
const fields=form.elements,contact=fields.contact
function method(){
 const m=fields.method.value
 document.querySelector('#prompt').textContent=m==='Email'?'Электронная почта *':'Имя в '+m+' *'
 contact.type=m==='Email'?'email':'text'
 contact.placeholder=m==='Email'?'name@example.ru':'@username'
 contact.pattern=m==='Telegram'?'@?[a-zA-Z][a-zA-Z0-9_]{4,31}':m==='Instagram'?'@?[a-zA-Z0-9._]{1,30}':'.+@.+[.].+'
 contact.title=m==='Telegram'?'От 5 до 32 символов, начните с латинской буквы':contact.placeholder
}
fields.method.onchange=method
method()
form.oninput=e=>e.target.setCustomValidity('')
form.onsubmit=e=>{
 e.preventDefault()
 error.textContent=''
 for(const input of form.querySelectorAll('input[required]'))if(!input.value.trim()){input.setCustomValidity('Заполните поле');input.reportValidity();return}
 const data=new FormData(form)
 let total=0
 Array.from(list.children).forEach((row,i)=>row.files.forEach(file=>{total+=file.size;data.append('photo'+i,file)}))
 if(total>48*1048576){error.textContent='Общий объём фотографий не должен превышать 48 МБ.';return}
 const x=new XMLHttpRequest()
 send.disabled=true;bar.hidden=false;bar.value=0
 form.inert=true
 x.open('POST','/api/apply');x.responseType='json';x.timeout=90000
 x.upload.onprogress=e=>{if(e.lengthComputable)bar.value=e.loaded/e.total*100}
 x.onloadend=()=>{
  form.inert=false;bar.hidden=true;send.disabled=false
  if(x.status===201&&x.response?.id){
   const done=document.querySelector('#success')
   form.hidden=true;done.hidden=false
   done.querySelector('p').textContent='Заявка № '+x.response.id+' сохранена. Мы рассмотрим книги и напишем вам.'
   done.focus();window.scrollTo(0,0)
  }else error.textContent=x.response?.error||'Сохранение не подтверждено. Проверьте подключение и повторите попытку.'
 }
 x.send(data)
}
