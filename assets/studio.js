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
    if(original){
      const match = new URL(target.src).pathname.match(/\/views\/[a-z]+-(\w+)\./);
      const file = match && ({
        producer:'lira-producer.png', chief:'lira-chief.png',course:'lira-course.png',
        light:'sx/light.webp',dark:'sx/dark.webp',home:'hm/en-1-home.webp',
        plan:'hm/en-2-plan.webp',simulation:'hm/en-3-simulation.webp',approval:'hm/en-4-approval.webp'
      })[match[1]];
      original.style.display = file ? 'block' : 'none';
      if(file)original.href = new URL('../'+file, target.src).href;
    }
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
