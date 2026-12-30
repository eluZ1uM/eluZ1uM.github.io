(() => {
  const one = s => document.querySelector(s);
  const projects = [...document.querySelectorAll('.project')];
  const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gallery = one('dialog');
  const cards = projects.map(p => p.querySelector('.summary'));
  function expand(i, open) {
    cards[i].setAttribute('aria-expanded', open);
    projects[i].querySelector('.fold').inert = !open;
  }
  cards.forEach((card, i) => {
    expand(i, false);
    card.onclick = () => {
      const open = card.getAttribute('aria-expanded') !== 'true';
      expand(i, open);
      const hash = '#' + projects[i].id;
      if (open || location.hash === hash) history.replaceState(null, '', open ? hash : '#products');
    };
  });
  function visit() {
    const i = projects.findIndex(p => '#' + p.id === location.hash);
    if (i < 0) return;
    expand(i, true);
    projects[i].scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange', visit);
  window.addEventListener('load', visit);
  document.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link && link.hash && link.hash === location.hash) visit();

  });
  document.addEventListener('keydown', e => {
    if (gallery.open && ['ArrowLeft','ArrowRight'].includes(e.key)) display(pos + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  let current = 0, pos = 0, shots = [];
  function fade(el) {
    if (motion() && el.animate) el.animate([{opacity:.35,transform:'scale(.98)'},{opacity:1,transform:'none'}], {duration:380,easing:'ease-out'});
  }
  const tag=document.createElement('span');
  tag.className='portfolio-type';
  one('.showcase .caption').append(tag);
  function captionFor(project){
    const label=one('.showcase .caption');
    label.textContent=project.querySelector('strong').textContent;
    tag.textContent=project.querySelector('.summary>span').textContent;
    label.append(tag);
  }
  captionFor(projects[0]);
  for(const img of document.querySelectorAll('.photo img')){
    const text=document.createElement('span');
    text.className='shot-title';text.setAttribute('aria-hidden','true');
    text.textContent=img.alt.split(' · ').at(-1);
    img.parentElement.append(text);
  }
  function feature(n) {
    current = (n + projects.length) % projects.length;
    const p = projects[current], photo = p.querySelector('.photo img');
    const caption = one('.showcase .caption');
    one('.intro').dataset.product=p.id;
    one('.introtext a[href*="#demo"]').href=p.id+'/#demo';
    captionFor(p);
    caption.href = one('.screen').href = '#' + p.id;
    one('.screen img').src = photo.src;
    one('.screen img').alt = photo.alt;
    one('.counter').textContent = '0' + (current+1) + ' / 04';
    fade(one('.screen img'));
  }
  try {
    const state=JSON.parse(sessionStorage.getItem('portfolio-switch'));
    sessionStorage.removeItem('portfolio-switch');
    if(state && state.path===location.pathname+location.hash && Date.now()-state.time<60000){
      projects.forEach((p,i)=>{if(state.expanded.includes(p.id))expand(i,true)});
      const index=projects.findIndex(p=>'#'+p.id===state.slide);
      if(index>0)feature(index);
    }
  }catch{}
  one('.showcase .switcher').setAttribute('aria-live','polite');
  one('.showcase .prev').onclick = () => feature(current-1);
  one('.showcase .next').onclick = () => feature(current+1);
  function display(n) {
    pos = (n+shots.length)%shots.length;
    const target = gallery.querySelector('img');
    target.src = shots[pos].src;
    target.alt = shots[pos].alt;
    const original = gallery.querySelector('.original');
    if(original)original.href=target.src;
    gallery.querySelector('.caption').textContent = target.alt + ' · ' + (pos+1) + '/' + shots.length;
    gallery.querySelectorAll('.switcher button').forEach(b => b.hidden = shots.length < 2);
    fade(target);
  }
  projects.forEach(p => {
    const group = [...p.querySelectorAll('.photo img')];
    group.forEach((img,i) => {
      img.parentElement.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        shots = group;
        display(i);
        gallery.showModal();
      };
    });
  });
  one('dialog .prev').onclick = () => display(pos-1);
  one('dialog .next').onclick = () => display(pos+1);
  one('.close').onclick = () => gallery.close();
  gallery.onclick = e => { if (e.target === gallery) gallery.close(); };
  const screen = one('.screen');
  let suppressTapUntil = 0, departure, tap;
  screen.addEventListener('pointerdown', e=>{
    if(e.pointerType==='mouse')return;
    tap=e.isPrimary ? {x:e.clientX,y:e.clientY,time:performance.now()} : null;
    screen.classList.add('touching');
  });
  screen.addEventListener('pointercancel',()=>{tap=null});
  screen.addEventListener('pointerup',e=>{
    const start=tap;
    tap=null;
    if(!start || !e.isPrimary || performance.now()-start.time>600)return;
    if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)return;
    // Some touch browsers suppress the first synthetic click after a horizontal swipe.
    suppressTapUntil=performance.now()+450;
    openSlide();
  });
  for(const name of ['pointerup','pointercancel','pointerleave']){
    screen.addEventListener(name,()=>screen.classList.remove('touching'));
  }
  screen.addEventListener('click', e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    if(performance.now()<suppressTapUntil){e.preventDefault();return}
    e.preventDefault();
    openSlide();
  });
  function openSlide(){
    const destination=screen.hash;
    const i=projects.findIndex(p=>'#'+p.id===destination);
    if(i<0||departure)return;
    if(motion())screen.classList.add('departing');
    departure=setTimeout(()=>{
      expand(i,true);
      if(location.hash!==destination)history.pushState(null,'',destination);
      cards[i].focus({preventScroll:true});
      projects[i].scrollIntoView({behavior:motion()?'smooth':'instant',block:'start'});
      screen.classList.remove('departing');
      departure=null;
    },motion()?290:0);
  }
  function swipe(el, step) {
    let x,y;
    el.addEventListener('touchstart',e => {
      x=e.touches.length === 1 ? e.touches[0].clientX : null;
      y=e.touches[0].clientY;
    },{passive:true});
    el.addEventListener('touchend',e => {
      const dx=e.changedTouches[0].clientX-x;
      if(x!==null && Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y)){
        suppressTapUntil=performance.now()+350;
        step(dx<0?1:-1);
      }
      x=null;
    },{passive:true});
  }
  swipe(one('.screen'), d => feature(current+d));
  swipe(one('dialog img'), d => display(pos+d));
  let timer;
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      one('.toast').textContent = ({en:'Copied',ru:'Скопировано',es:'Copiado',fr:'Copié',de:'Kopiert',pt:'Copiado',zh:'已复制'})[root.lang];
      clearTimeout(timer);
      timer = setTimeout(() => one('.toast').textContent='',2400);
    } catch { prompt(one('.copy').textContent,value); }
  }
  one('.copy').onclick = () => copy(one('.direct').href.slice(7).split('?')[0]);
  projects.forEach(p => p.querySelector('.share').onclick = () => copy(new URL(p.id+'/',location.href).href));
})();

(() => {
  const hero = document.querySelector('.screen');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  hero.addEventListener('pointermove', e => {
    if (motion.matches || e.pointerType !== 'mouse') return;
    const box = hero.parentElement.getBoundingClientRect();
    const x = (e.clientX-box.left)/box.width, y = (e.clientY-box.top)/hero.offsetHeight;
    for (const [name,value] of Object.entries({rx:(.5-y)*9+'deg',ry:(x-.5)*12+'deg',mx:x*100+'%',my:y*100+'%'}))
      hero.style.setProperty('--'+name,value);
  });
  const store = document.createElement('div');
  store.className = 'wrap releases';
  store.innerHTML = '<b>Microsoft Store</b>';
  document.querySelector('.intro').after(store);
  const modal = document.createElement('dialog');
  modal.className='studio-film';
  modal.innerHTML='<video controls playsinline muted></video><button class="close" type="button">×</button>';
  modal.querySelector('button').ariaLabel=document.querySelector('dialog .close').ariaLabel || 'Close';
  document.body.append(modal);
  const video=modal.querySelector('video');
  modal.onclick=e=>{if(e.target!==video)modal.close()};
  modal.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
  const base = new URL('films/',document.currentScript.src);
  document.querySelectorAll('.project').forEach(p=>{
    const summary=p.querySelector('.summary');
    const name=summary.querySelector('strong').textContent;
    const listing=p.querySelector('a[href*="apps.microsoft.com"]');
    if(listing){
      const link=document.createElement('a');
      link.href=listing.href;
      link.append(summary.querySelector('img').cloneNode(),name+' ↗');
      store.append(link);
    }
    const cover=new Image();
    cover.alt='';cover.loading='lazy';cover.className='cover';
    cover.src=p.querySelector('.photo img').src;
    summary.append(cover);
    const shell=document.createElement('div');
    shell.className='cover-shell';
    summary.before(shell);
    const play=document.createElement('button');
    play.type='button';play.className='film-link';
    play.textContent='0:08';
    play.setAttribute('aria-label',name+' · Video 0:08');
    play.onclick=()=>{
      modal.setAttribute('aria-label',name);
      const lang=document.documentElement.lang;
      video.src=new URL(p.id+(lang==='en'?'':'-'+lang)+'.mp4',base);
      modal.showModal();
      video.play().catch(()=>{});
    };
    shell.append(summary,play);
  });
})();

// Decorative signals use a fixed viewBox so switching scenes never changes layout.
(() => {
  const intro = document.querySelector('.intro');
  const stage = intro.querySelector('.showcase');
  const patterns = {
    lira: Array.from({length:99}, (_,i)=>{
      const h=2+Math.abs(Math.sin(i*.29)*Math.cos(i*.073))*27;
      return 'M'+(i*6+6)+' '+(32-h)+'v'+(2*h);
    }).join(''),
    helmavio:'M0 48H95L125 18H248L275 45H366L400 11H490L528 49H600 M70 48L110 8H172 M315 45L349 11H400',
    scribnox:'M0 36Q140 -12 300 46Q460 -12 600 36 M0 44Q140 -4 300 54Q460 -4 600 44 M0 52Q140 4 300 62Q460 4 600 52',
    pushup:'M0 34H96L108 23L122 44L141 6L161 58L176 34H335L352 19L372 49L390 4L410 61L429 34H600'
  };
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 600 64');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('signal');
  stage.prepend(svg);
  function draw(){
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d',patterns[intro.dataset.product]);
    path.setAttribute('pathLength','1');
    svg.replaceChildren(path);
  }
  new MutationObserver(draw).observe(intro,{attributes:true,attributeFilter:['data-product']});
  draw();
})();

// Use consistent vector arrows even on systems without a symbol font.
for (const link of document.querySelectorAll('a,button')) {
  const node=link.lastChild;
  if(node?.nodeType!==Node.TEXT_NODE)continue;
  const match=node.data.match(/([↗↓←→])\s*$/);
  if(!match)continue;
  const angle={'↗':-45,'↓':90,'←':180,'→':0}[match[1]];
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 20 20');
  icon.setAttribute('aria-hidden','true');
  icon.style.cssText='width:1em;height:1em;flex:none;vertical-align:middle;transform:rotate('+angle+'deg)';
  icon.innerHTML='<path d="M2 10h16m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
  node.data=node.data.slice(0,match.index);
  link.append(icon);
}
