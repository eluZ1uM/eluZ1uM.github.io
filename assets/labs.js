(() => {
'use strict';
const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const action=k=>$('[data-action="'+k+'"]');
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function download(url,file){
  const a=document.createElement('a');
  a.href=url;a.download=file;a.click();
}
function saveText(text,file){
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  download(url,file);
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function wave(canvas,samples,progress=0){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  for(let x=0;x<w;x+=6){
    let peak=.02;
    if(samples){
      const i=Math.floor(x/w*samples.length);
      const end=Math.min(samples.length,Math.ceil((x+6)/w*samples.length));
      for(let j=i;j<end;j+=Math.max(1,Math.floor((end-i)/90)))peak=Math.max(peak,Math.abs(samples[j]));
    }
    const size=Math.min(.97,peak*1.6)*h;
    ctx.fillStyle=x<progress*w?'#58ddbe':'#ad94fd';
    ctx.fillRect(x,(h-size)/2,4,size);
  }
}

if($('.intro .screen')){
  const screen=$('.intro .screen'),aura=$('.aura');
  screen.addEventListener('pointermove',e=>{
    if(reduce()||e.pointerType!=='mouse')return;
    const r=screen.getBoundingClientRect();
    aura.style.setProperty('--x',((e.clientX-r.left)/r.width-.5)*48+'px');
    aura.style.setProperty('--y',((e.clientY-r.top)/r.height-.5)*48+'px');
  });
  screen.addEventListener('pointerleave',()=>{aura.style.cssText=''});
}

for(const film of all('.film')){
  const video=film.querySelector('video');
  film.addEventListener('toggle',()=>{
    if(!film.open)video.pause();
    else if(video.readyState===0)video.load();
  });
}
if($('#order')){
  const form=$('#order'), review=$('#review'), output=$('#review pre');
  form.oninput=()=>{review.hidden=true;$('#sendBrief').removeAttribute('href')};
  const labels={
    en:['Project','Idea','Have an idea?','Suggest an app or an improvement. No budget or deadline needed.','Your idea','Review idea'],
    ru:['Проект','Идея','Есть идея?','Предложите новое приложение или улучшение. Бюджет и сроки не нужны.','Ваша идея','Проверить идею'],
    es:['Proyecto','Idea','¿Tienes una idea?','Propón una aplicación o una mejora, sin presupuesto ni plazos.','Tu idea','Revisar idea'],
    fr:['Projet','Idée','Une idée ?','Proposez une application ou une amélioration, sans budget ni délai.','Votre idée','Relire mon idée'],
    de:['Projekt','Idee','Hast du eine Idee?','Schlage eine App oder eine Verbesserung vor. Budget und Frist sind nicht nötig.','Deine Idee','Idee prüfen'],
    pt:['Projeto','Ideia','Tem uma ideia?','Sugira um aplicativo ou uma melhoria. Não precisa informar orçamento nem prazo.','Sua ideia','Revisar ideia'],
    zh:['项目','想法','有新想法吗？','欢迎提出新应用或改进建议，无需填写预算或截止日期。','你的想法','预览想法']
  }[document.documentElement.lang];
  const heading=$('#contact h2'), info=heading.nextElementSibling;
  const direct=$('#contact .direct'), initial=direct.href;
  const submit=form.querySelector('[type=submit] span'), original=submit.textContent;
  const fields=[...form.querySelectorAll('label')];
  const switcher=document.createElement('div');
  switcher.className='intent';
  switcher.innerHTML='<button type="button" aria-controls="order"></button><button type="button" aria-controls="order"></button>';
  heading.before(switcher);
  const title=document.createElement('h2'), hint=document.createElement('p');
  title.textContent=labels[2];hint.textContent=labels[3];
  info.after(title,hint);
  const suggestion=document.createElement('label');
  suggestion.className='wide';
  suggestion.innerHTML='<span></span><textarea name="idea" maxlength="780" rows="5" required></textarea>';
  suggestion.firstChild.textContent=labels[4];
  form.prepend(suggestion);
  let ideaMode=false;
  function changeMode(next){
    ideaMode=next;
    const networks=direct.closest('.networks');
    if(next)form.after(networks);
    else form.before(networks);
    Array.from(switcher.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(next))));
    for(const el of [...fields,heading,info])el.hidden=next;
    for(const el of [title,hint,suggestion])el.hidden=!next;
    for(const field of form.querySelectorAll('label :is(input,select,textarea)'))
      field.disabled=field.closest('label').hidden;
    submit.textContent=next?labels[5]:original;
    direct.href=next?initial.split('?')[0]+'?subject='+encodeURIComponent('eluZ1uM · '+labels[1]):initial;
    form.oninput();
    output.textContent='';
  }
  Array.from(switcher.children).forEach((b,i)=>{
    b.textContent=labels[i];b.onclick=()=>changeMode(i===1);
  });
  changeMode(false);
  form.onsubmit=e=>{
    e.preventDefault();
    const text=ideaMode?form.elements.idea.value.trim():fields.map(label=>{
      const field=label.querySelector('input,textarea,select');
      const name=label.querySelector('span').textContent;
      if(field.type==='checkbox')return field.checked?'✓ '+name:'';
      return name+' — '+(field.value.trim()||form.elements.platform.options[0].text);
    }).filter(Boolean).join('\n');
    if(!text){form.elements.idea.value='';form.elements.idea.reportValidity();return}
    output.textContent=text;
    $('#sendBrief').href='mailto:ooooooo532@gmail.com?subject='+encodeURIComponent('eluZ1uM · '+(ideaMode?labels[1]:form.elements.kind.value))+'&body='+encodeURIComponent(text);
    review.hidden=false;
    review.scrollIntoView({block:'nearest'});
  };
  action('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(output.textContent);
      const btn=action('copy');btn.classList.add('done');
      setTimeout(()=>btn.classList.remove('done'),1800);
    }catch{prompt(action('copy').textContent,output.textContent)}
  };
  action('download').onclick=()=>saveText(output.textContent,'eluZ1uM.txt');
}

if($('#mixer')){
  const tracks=all('[data-track]'), play=action('listen'), canvas=$('#mixer canvas');
  const names=['dry','lead0','drums0','bass0','keys0','pluck0','pad0','drums2','bass2'];
  let audio, offset=0, started=0, dry=false, variant=0,playing=false,frame;
  const nodes={}, buffers={}, gains={};
  const pressed=(btn,on)=>btn.setAttribute('aria-pressed',String(on));
  function sync(){
    const active=new Set(dry?['dry']:tracks.filter(btn=>btn.getAttribute('aria-pressed')==='true').map(btn=>{
      const k=btn.dataset.track;
      return k+(['drums','bass'].includes(k)?variant:0);
    }));
    for(const name of names){
      if(gains[name])gains[name].gain.setTargetAtTime(active.has(name)?(name==='dry' ? .68 : .48):0,audio.currentTime,.018);
    }
    pressed(action('raw'),dry);pressed(action('mixed'),!dry);
    pressed(action('half'),variant===2);pressed(action('groove'),variant===0);
    $('#mixer').classList.toggle('solo',dry);
  }
  action('raw').onclick=()=>{dry=true;sync()};
  action('mixed').onclick=()=>{dry=false;tracks.forEach(b=>pressed(b,true));sync()};
  for(const btn of tracks)btn.onclick=()=>{
    dry=false;pressed(btn,btn.getAttribute('aria-pressed')!=='true');sync();
  };
  for(const [k,n] of [['half',2],['groove',0]])action(k).onclick=()=>{dry=false;variant=n;sync()};
  function draw(){
    const time=playing?Math.max(0,audio.currentTime-started):offset;
    if(time>=16){stop(true);return}
    $('#mixer output').textContent='00:'+String(Math.floor(time)).padStart(2,'0')+' / 00:16';
    wave(canvas,buffers.dry?.getChannelData(0),time/16);
    if(playing)frame=requestAnimationFrame(draw);
  }
  function stop(reset=false){
    if(!playing)return;
    playing=false;cancelAnimationFrame(frame);
    offset=reset?0:Math.max(0,Math.min(15.99,audio.currentTime-started));
    Object.values(nodes).forEach(n=>{n.stop();n.disconnect()});
    play.firstElementChild.hidden=false;play.lastElementChild.hidden=true;
    draw();
  }
  window.addEventListener('pagehide',()=>stop(true));
  sync();draw();
  play.onclick=async()=>{
    if(playing){stop();return}
    play.disabled=true;
    $('#mixer [role=alert]').hidden=true;
    try{
      audio??=new AudioContext();
      await audio.resume();
      await Promise.all(names.map(async name=>{
        if(buffers[name])return;
        const r=await fetch('/assets/music/'+name+'.mp3');
        if(!r.ok)throw Error();
        buffers[name]=await audio.decodeAudioData(await r.arrayBuffer());
      }));
      if(document.hidden)return;
      started=audio.currentTime+.09-offset;
      for(const name of names){
        if(!gains[name]){
          const gain=gains[name]=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
        }
        const n=nodes[name]=audio.createBufferSource();
        n.buffer=buffers[name];n.connect(gains[name]);n.start(started+offset,offset);
      }
      sync();playing=true;play.firstElementChild.hidden=true;play.lastElementChild.hidden=false;draw();
    }catch{$('#mixer [role=alert]').hidden=false}
    finally{play.disabled=false}
  };
}

if($('#book')){
  const field=$('#book textarea'),title=$('#book input'),canvas=$('#book canvas'),paper=$('.paper');
  const ctx=canvas.getContext('2d');
  const starter=$('.hero-copy .lead').textContent;
  field.placeholder=starter;
  let index=0, dark=false;
  function render(){
    const text=Array.from(field.value.trim()||starter);
    const size=Number($('#book select').value);
    const total=Math.ceil(text.length/size);
    $('#book output').textContent=total;
    index=Math.min(total,Math.max(0,index));
    $('#book .controls b').textContent=index+' / '+total;
    action('prev').disabled=index===0;
    action('next').disabled=index>=total;
    canvas.hidden=index>0;paper.hidden=!index;
    paper.classList.toggle('night',dark);
    paper.textContent=index?text.slice((index-1)*size,index*size).join(''):'';
    paper.scrollTop=0;
    const ink=dark?'#e8d1a5':'#222c25';
    ctx.fillStyle=dark?'#1c2035':'#eee6d3';ctx.fillRect(0,0,720,1000);
    ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(28,28,664,944);
    ctx.save();ctx.beginPath();ctx.rect(46,382,628,536);ctx.clip();
    for(let i=0;i<26;i++){
      ctx.beginPath();ctx.ellipse(355,700,340,92,i*.12,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='54px Georgia, serif';
    const phrase=Array.from(title.value.trim()||'Scribnox');
    for(let i=0;i<phrase.length;i+=15)ctx.fillText(phrase.slice(i,i+15).join(''),360,158+65*(i/15),602);
    if(!reduce())(index?paper:canvas).animate([{opacity:.3,transform:'perspective(900px) rotateY(-12deg)'}, {opacity:1,transform:'none'}],{duration:330});
  }
  for(const input of [title,field,$('#book select')])input.oninput=()=>{index=input===title?0:1;render()};
  action('paper').onclick=()=>{dark=false;render()};
  action('night').onclick=()=>{dark=true;render()};
  action('next').onclick=()=>{index++;render()};
  action('prev').onclick=()=>{index--;render()};
  action('cover').onclick=()=>download(canvas.toDataURL(),'cover.png');
  render();
}

if($('#agents')){
  const roles=all('#agents input'),mission=$('#agents select'),result=$('#decision');
  const team=()=>roles.filter(el=>el.checked).map(el=>el.parentElement.textContent);
  function reset(){
    result.hidden=true;
    action('approve').hidden=false;
    $('#decision output').hidden=true;
    action('simulate').disabled=action('plan').disabled=team().length===0;
    $('.chain').replaceChildren(...team().map((name,i)=>{
      const tag=document.createElement('span');tag.textContent=name;
      tag.style.setProperty('--index',i);return tag;
    }));
    all('#decision p').forEach((p,i)=>p.hidden=i!==mission.selectedIndex);
  }
  mission.onchange=()=>{
    roles.forEach(el=>el.checked=el.value!==(mission.value==='launch'?'analyst':'dev'));
    reset();
  };
  roles.forEach(el=>el.onchange=reset);
  action('simulate').onclick=()=>{reset();result.hidden=false};
  action('approve').onclick=()=>{action('approve').hidden=true;$('#decision output').hidden=false};
  action('plan').onclick=()=>saveText([mission.selectedOptions[0].text,team().join(' → '),$('#decision p:not([hidden])').textContent,result.querySelector('output').hidden?'':result.querySelector('output').textContent].join('\n'),'Helmavio.txt');
  mission.onchange();
}

if($('#duel')){
  const buttons=all('.arena button'),scores=all('#duel output');
  let clock,deadline,nextAt,target,playing=false;
  function end(){
    clearInterval(clock);playing=false;
    action('start').disabled=false;action('stop').disabled=true;
    buttons.forEach(btn=>{btn.classList.remove('active');btn.disabled=true});
  }
  function next(){
    target=Math.random()<.5?0:1;
    buttons.forEach((btn,i)=>btn.classList.toggle('active',i===target));
    nextAt=performance.now()+770;
  }
  function score(player){scores[player].textContent=Number(scores[player].textContent)+1;next()}
  function tick(){
    const left=deadline-performance.now();
    $('#duel .controls b').textContent=Math.max(0,Math.ceil(left/1000))+' s';
    if(left<=0){end();return}
    if(performance.now()>=nextAt)score(1);
  }
  action('start').onclick=()=>{
    playing=true;action('start').disabled=true;action('stop').disabled=false;
    scores.forEach(el=>el.textContent=0);
    buttons.forEach(b=>b.disabled=false);
    deadline=performance.now()+15000;next();tick();clock=setInterval(tick,40);
  };
  action('stop').onclick=end;
  buttons.forEach((btn,i)=>btn.onclick=()=>{tick();if(playing)score(i===target?0:1)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)end()});
  end();
}

if($('#tempo')){
  let taps=[],clock,ctx,seq=0;
  action('tap').onclick=()=>{
    const now=performance.now();
    if(now-taps.at(-1)>2400){taps=[];$('#tempo').textContent='— BPM'}
    if(now-taps.at(-1)<90)return;
    taps.push(now);taps=taps.slice(-10);
    if(taps.length>1)$('#tempo').textContent=Math.round(60000*(taps.length-1)/(now-taps[0]))+' BPM';
    $('#pulse').replaceChildren(...taps.map(()=>document.createElement('i')));
  };
  action('clear').onclick=()=>{taps=[];$('#tempo').textContent='— BPM';$('#pulse').replaceChildren()};
  const file=$('#audiofile');
  file.onchange=async()=>{
    const id=++seq;
    $('#audio [role=alert]').hidden=true;
    $('#duration').textContent='';
    wave($('#waveform'));
    if(!file.files[0])return;
    try{
      if(file.files[0].size>12000000)throw Error();
      ctx??=new OfflineAudioContext(1,1,12000);
      const data=await ctx.decodeAudioData(await file.files[0].arrayBuffer());
      if(id!==seq)return;
      wave($('#waveform'),data.getChannelData(0));
      $('#duration').textContent=data.duration.toFixed(1)+' s';
    }catch{if(id===seq)$('#audio [role=alert]').hidden=false}
  };
  function stop(){
    clearInterval(clock);action('clock').disabled=false;$('#timer select').disabled=false;
  }
  function show(t){$('#timer strong').textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')}
  $('#timer select').onchange=e=>show(+e.target.value);
  action('clock').onclick=()=>{
    const until=Date.now()+Number($('#timer select').value)*1000;
    action('clock').disabled=true;$('#timer select').disabled=true;
    clock=setInterval(()=>{const left=Math.max(0,Math.ceil((until-Date.now())/1000));show(left);if(!left)stop()},100);
  };
  action('stopClock').onclick=stop;
}
})();
