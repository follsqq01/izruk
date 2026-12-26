const one=s=>document.querySelector(s), names=['Начало','О проекте','Выкуп книг','Как это работает','Подписка','Вопросы'], pages=[...document.querySelectorAll('section')], mobile=matchMedia('(max-width:767px)'),toc=one('#contents')
const pad=n=>String(n).padStart(2,'0')
pages.forEach((s,i)=>{
 s.style.setProperty('--i',i)
 const link=document.createElement('a')
 link.href='#'+s.id
 link.className='tab'
 link.innerHTML='<b>('+pad(i+1)+'.)</b><strong>'+names[i]+'</strong>'
 s.prepend(link)
 toc.append(link.cloneNode(true))
 s.children[1].insertAdjacentHTML('afterbegin','<header><a href="#home" aria-label="ИЗРУК — начало"><img class="logo" src="assets/izruk.png" alt="ИЗРУК"></a><button type="button" class="menu">Оглавление</button></header>')
})
function openPage(){
 const n=Math.max(0,pages.findIndex(s=>s.id===location.hash.slice(1)))
 pages.forEach((s,i)=>{
  s.classList.toggle('covered',i<n && s.classList.contains('current'))
  s.classList.toggle('right',i>n)
  s.classList.toggle('current',i===n)
  s.children[1].inert=i!==n&&!mobile.matches
  s.children[0].setAttribute('aria-current',i===n?'page':'false')
  if(i===n)s.children[1].scrollTop=0
 })
 if(mobile.matches&&location.hash)pages[n].scrollIntoView()
}
document.querySelectorAll('.menu').forEach(b=>b.onclick=()=>toc.showModal())
toc.onclick=e=>{toc.close();if(e.target.closest('a')?.hash===location.hash)openPage()}
onhashchange=openPage
mobile.onchange=openPage
openPage()
requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('ready')))
const faq=[
['Какие книги вы покупаете?','Художественную литературу, нон-фикшн, книги об искусстве, дизайне, фотографии и визуальной культуре. Каждое предложение рассматриваем индивидуально.'],
['Как вы определяете цену?','Учитываем издание, его состояние и спрос. После рассмотрения заявки сообщим, какие книги готовы выкупить и за сколько. Решение остаётся за вами.'],
['А если книга не в идеальном состоянии?','Ничего страшного. Потёртости, загнутые уголки и пометки на полях допустимы. Главное, чтобы все страницы были на месте, а книгу было удобно читать.'],
['Можно предложить сразу несколько книг?','Конечно! Одной заявки достаточно для целой стопки книг. Просто перечислите издания, которые хотите предложить.'],
['Обязательно прикладывать фотографии?','Нет, но с ними нам будет проще оценить книги. Если фотографий нет, достаточно описать издания и их состояние.'],
['Что происходит после отправки заявки?','Мы изучим ваше предложение и свяжемся с вами по указанному контакту. Расскажем, какие книги готовы выкупить, и предложим цену.'],
['Как передать книги и получить деньги?','Если вас устроит предложение, договоримся о способе передачи книг и оплаты. Все детали обсудим лично.'],
['Что, если мои книги вам не подойдут?','Такое бывает. Мы не можем выкупить каждую книгу, но обязательно сообщим о решении. До согласования выкупа книги остаются у вас.']]
one('#questions').innerHTML=faq.map(([q,a],i)=>'<div><button aria-controls="a'+i+'" aria-expanded="false">'+q+'</button><div id="a'+i+'"><p>'+a+'</p></div></div>').join('')
one('#questions').onclick=e=>{const b=e.target.closest('button');if(b)b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')==='false')}
one('#subscribe').onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,msg=f.querySelector('[role=status]'),btn=f.querySelector('button')
 btn.disabled=true;msg.textContent='Сохраняем…'
 try{const res=await fetch('/api/news',{method:'POST',body:new FormData(f)})
 if(!res.ok||!(await res.json()).saved)throw Error()
 f.reset();msg.textContent='Спасибо! Вы в списке подписчиков.'}
 catch{msg.textContent='Не удалось сохранить адрес. Проверьте подключение к серверу и попробуйте ещё раз.'}
 finally{btn.disabled=false}
}

const observer=new IntersectionObserver(entries=>{
 for(const item of entries)if(item.isIntersecting)item.target.classList.add('printed')
},{threshold:.2})
document.querySelectorAll('.stamp,figure').forEach(el=>observer.observe(el))