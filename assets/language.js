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
    const area=document.getElementById('products')?.getBoundingClientRect();
    if(area&&area.top<innerHeight*.55&&area.bottom>120){
      const visible=[...document.querySelectorAll('.project')].find(p=>{
        const r=p.getBoundingClientRect();return r.top<innerHeight*.55&&r.bottom>120
      });
      a.hash=visible&&expanded.includes(visible.id)?visible.id:'products';
    }
    remember('portfolio-switch', JSON.stringify({
      path:a.pathname+a.hash,expanded,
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

(() => {
  const api='https://eluz1um-account.mechanic-inverness.workers.dev/api/';
  if(location.origin!=='https://eluz1um.github.io')return;
  const lang=document.documentElement.lang;
  const page=location.pathname.split('/').filter(Boolean).filter(x=>x!==lang&&x!=='index.html')[0]||'home';
  const send=(event,subject)=>fetch(api+'count',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify({event,subject,lang})}).catch(()=>{});
  send('view',page);
  let demo=false;
  document.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    if(!demo&&e.target.closest('#demo button,#demo select,#demo textarea,#demo input')){
      demo=true;send('demo',page)
    }
    const a=e.target.closest('a');
    if(!a)return;
    const channel=a.protocol==='mailto:'?'email':({'www.linkedin.com':'linkedin','www.tiktok.com':'tiktok','x.com':'x'})[a.hostname];
    if(channel)send('contact',channel);
  },true);
  if(page==='home')fetch(api+'content?lang='+lang,{credentials:'omit',referrerPolicy:'no-referrer'})
    .then(r=>r.ok?r.json():{}).then(data=>{
      for(const el of document.querySelectorAll('[data-live]')){
        const value=data[el.dataset.live];
        if(typeof value==='string'&&value)el.textContent=value;
      }
    }).catch(()=>{});
})();

(async()=>{
 const base='https://eluz1um-video.mechanic-inverness.workers.dev/';
 const slug=location.pathname.split('/').filter(s=>s&&s!=='index.html').pop();
 const apps=['lira','helmavio','scribnox','pushup'];
 const home=document.querySelector('.project');
 if(!home&&!apps.includes(slug))return;
 try{
  const response=await fetch(base,{credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return;
  const items=await response.json();
  for(const key of apps){
   const target=home?document.querySelector('[data-live="copy.'+key+'"]'):key===slug?document.querySelector('#demo'):null;
   if(!target||!items[key]?.version)continue;
   const video=document.createElement('video');
   video.controls=true;video.playsInline=true;video.preload='none';
   video.style.cssText='display:block;width:100%;max-height:65vh;background:#111;border-radius:15px;margin:20px auto';
   video.setAttribute('aria-label',key+' · MP4');
   video.onerror=()=>video.remove();
   video.src=base+key+'?v='+encodeURIComponent(items[key].version);
   if(home)target.after(video);else target.append(video);
  }
 }catch{}
})();
