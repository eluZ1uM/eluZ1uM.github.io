(() => {
  const box = document.querySelector('.language');
  const trigger = box.querySelector('button');
  const panel = box.querySelector('div');
  const links = [...panel.querySelectorAll('a')];
  const current = document.documentElement.lang;
  const menuButton = document.querySelector('#menu');
  const remember = (key,value) => {try { sessionStorage.setItem(key,value); } catch {}};
  const languages = {'en':'English','ru':'Русский','es':'Español','fr':'Français','de':'Deutsch','pt':'Português','zh':'简体中文'};
  function refresh(){
    for (const a of links) {
      a.hash = location.hash;
      a.search = location.search;
    }
  }
  function toggle(open){
    if(open)document.querySelector('.catalog')?.removeAttribute('open');
    if(open && menuButton?.getAttribute('aria-expanded')==='true') menuButton.click();
    trigger.setAttribute('aria-expanded',String(open));
    panel.inert = !open;
    if(open) refresh();
  }
  trigger.onclick = () => toggle(panel.inert);
  links.forEach(a => a.addEventListener('click',e=>{
    refresh();
    if(e.ctrlKey || e.metaKey || e.shiftKey)return;
    if(a.lang===current){e.preventDefault();toggle(false);trigger.focus();return}
    const expanded=[...document.querySelectorAll('.project .summary[aria-expanded=true]')].map(el=>el.closest('.project').id);
    remember('portfolio-switch', JSON.stringify({
      path:a.pathname+location.hash,expanded,
      slide:document.querySelector('.screen')?.hash, time:Date.now()
    }));
    try{localStorage.setItem('elz-lang',a.lang)}catch{}
  }));
  box.onkeydown=e=>{
    if(e.key==='Escape'){toggle(false);trigger.focus();return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    const i=links.indexOf(document.activeElement), n=links.length;
    toggle(true);
    links[e.key==='Home'?0:e.key==='End'?n-1:i<0?(e.key==='ArrowUp'?n-1:0):(i+(e.key==='ArrowUp'?-1:1)+n)%n].focus();
  };
  box.onfocusout=e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))toggle(false)};
  document.addEventListener('click',e=>{if(!box.contains(e.target))toggle(false)});
  trigger.title = languages[current];
  refresh();
})();
