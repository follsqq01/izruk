if(location.hostname.endsWith('.github.io')){
  for(const form of document.querySelectorAll('#subscribe,#request')){
    const button=form.querySelector('button.action')
    button.disabled=true
    button.textContent=form.id==='subscribe'?'Подписка скоро откроется':'Приём заявок скоро откроется'
    form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation()},true)
  }
}
