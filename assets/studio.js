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
  function feature(n) {
    current = (n + projects.length) % projects.length;
    const p = projects[current], photo = p.querySelector('.photo img');
    const caption = one('.showcase .caption');
    caption.textContent = p.querySelector('strong').textContent;
    caption.href = one('.screen').href = '#' + p.id;
    one('.screen img').src = photo.src;
    one('.screen img').alt = photo.alt;
    one('.counter').textContent = '0' + (current+1) + ' / 04';
    fade(one('.screen img'));
  }
  one('.showcase .switcher').setAttribute('aria-live','polite');
  one('.showcase .prev').onclick = () => feature(current-1);
  one('.showcase .next').onclick = () => feature(current+1);
  function display(n) {
    pos = (n+shots.length)%shots.length;
    const target = gallery.querySelector('img');
    target.src = shots[pos].src;
    target.alt = shots[pos].alt;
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
  function swipe(el, step) {
    let x,y;
    el.addEventListener('touchstart',e => {
      x=e.touches.length === 1 ? e.touches[0].clientX : null;
      y=e.touches[0].clientY;
    },{passive:true});
    el.addEventListener('touchend',e => {
      const dx=e.changedTouches[0].clientX-x;
      if(x!==null && Math.abs(dx)>55 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y)) step(dx<0?1:-1);
      x=null;
    },{passive:true});
  }
  swipe(one('.screen'), d => feature(current+d));
  swipe(one('dialog img'), d => display(pos+d));
  let timer;
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      one('.toast').textContent = ru ? 'Скопировано' : 'Copied';
      clearTimeout(timer);
      timer = setTimeout(() => one('.toast').textContent='',2400);
    } catch { prompt(ru?'Скопируйте текст':'Copy this text',value); }
  }
  one('.copy').onclick = () => copy(one('.contact a').href.slice(7).split('?')[0]);
  projects.forEach(p => p.querySelector('.share').onclick = () => copy(new URL('#'+p.id,location.href).href));
})();
