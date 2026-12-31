'use strict';
const $=s=>document.querySelector(s),panel=$('#panel'),nav=$('nav'),language=$('#lang');
const locales=['en','ru','de','fr','es','pt','zh'],query=new URLSearchParams(location.search);
const ownerMode=location.pathname.startsWith('/admin/');
const lang=locales.includes(query.get('lang'))?query.get('lang'):ownerMode?'ru':'en',base='https://eluz1um.github.io/'+(lang==='en'?'':lang+'/');
const t=s=>s.split('|')[locales.indexOf(lang)]||s.split('|')[0];
const projects={helmavio:'Helmavio',scribnox:'Scribnox',lira:'Lira Studio',pushup:'PushUp Battle'};
const statusNames=[t('New|Новая|Neu|Nouvelle|Nueva|Nova|新建'),t('In progress|В работе|In Arbeit|En cours|En curso|Em andamento|处理中'),t('Closed|Закрыта|Geschlossen|Fermée|Cerrada|Fechada|已关闭')];
const labels={view:t('Page views|Просмотры|Aufrufe|Vues|Vistas|Visualizações|浏览量'),demo:t('Demo interactions|Действия в демо|Demo-Interaktionen|Interactions démo|Interacciones|Interações|演示互动'),contact:t('Contact clicks|Клики по контактам|Kontaktklicks|Clics de contact|Clics de contacto|Cliques de contato|联系点击'),account:t('Account opens|Открытия кабинета|Kontozugriffe|Accès au compte|Accesos|Acessos|账户访问')};
const account=t('Your studio|Твой кабинет|Dein Studio|Votre studio|Tu estudio|Seu estúdio|个人中心'),save=t('Save|Сохранить|Speichern|Enregistrer|Guardar|Salvar|保存'),saved=t('Saved|Сохранено|Gespeichert|Enregistré|Guardado|Salvo|已保存'),remove=t('Remove|Убрать|Entfernen|Retirer|Quitar|Remover|移除');
let token,me,admin,days=7,page=ownerMode?'stats':'projects',timer;
language.value=lang;document.documentElement.lang=lang;language.onchange=()=>location.search='?lang='+language.value;
$('#home').href=base;$('#privacy').href=base+'legal/';$('#privacy').textContent=t('Privacy & terms|Условия и данные|Datenschutz|Confidentialité|Privacidad|Privacidade|隐私条款');
function el(tag,parent,txt='',cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=txt;parent.append(e);return e
}
const div=(p,cls)=>el('div',p,'',cls),card=p=>div(p,'card'),row=p=>div(p,'row');
function toast(msg){const out=$('#toast');out.hidden=false;out.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>out.hidden=true,5500)}
function error(e){
 if(ownerMode&&e.status===403)return toast(t('Owner key or valid setup code required.|Нужен ключ владельца или действующий код первого входа.'));
 if(e.status===401&&me){me=null;admin=null;login()}
 toast(e.status===409?t('Changed elsewhere. Reload first.|Текст изменён. Обнови страницу.'):e.status===429?t('Limit reached. Try later.|Достигнут лимит. Попробуй позже.'):t('Could not finish. Check your passkey or connection.|Не удалось. Проверь ключ доступа и соединение.|Passkey oder Verbindung prüfen.|Vérifiez la clé et la connexion.|Comprueba tu clave y conexión.|Verifique a chave e a conexão.|请检查通行密钥和连接。'))
}
function btn(parent,txt,fn,cls=''){
 const b=el('button',parent,txt,cls);b.onclick=async()=>{b.disabled=true;try{await fn(b)}catch(e){error(e)}finally{b.disabled=false}};return b
}
function select(parent,items,current,label){
 const sel=el('select',parent);sel.setAttribute('aria-label',label);
 for(const [v,n] of Object.entries(items))el('option',sel,n).value=v;
 sel.value=current;return sel
}
async function api(route,data){
 const server=location.hostname==='localhost'?'':'https://eluz1um-account.mechanic-inverness.workers.dev';
 const headers=token?{Authorization:'Bearer '+token}:{};
 const r=await fetch(server+'/api/'+route,{credentials:'omit',headers,...(data===undefined?{}:{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(data)})});
 if(!r.ok)throw r;
 return r.json()
}
async function auth(kind){
 const {ticket,opts}=await api('options',{kind});
 const {startRegistration,startAuthentication}=SimpleWebAuthnBrowser;
 const response=await (kind==='new'?startRegistration:startAuthentication)({optionsJSON:opts});
 token=(await api('verify',{ticket,response})).token;await init()
}
let setupKey=ownerMode?new URLSearchParams(location.hash.slice(1)).get('setup'):null;
if(setupKey)history.replaceState(null,'',location.pathname+location.search);
async function ownerAccess(a){
 const note=el('p',a,t('Checking access…|Проверяю доступ…'));
 try{
  const {ready}=await api('owner-status');
  if(!ready&&!setupKey){
   note.textContent=t('Open the private setup link on your computer to finish connecting Google Authenticator.|Сначала открой личную ссылку настройки Google Authenticator на компьютере.');
   btn(a,t('Refresh|Обновить'),login);return
  }
  if(ready)setupKey=null;
  note.textContent=ready?t('Enter your password and Google Authenticator code.|Введи пароль и код из Google Authenticator.'):t('Choose a password of at least 12 characters. Confirm with Google Authenticator.|Придумай пароль от 12 символов и подтверди его кодом из Google Authenticator.');
  const form=el('form',a,'','setup');form.method='post';
  function field(title,name,type,autocomplete){
   const x=el('input',el('label',form,title));x.name=name;x.type=type;x.autocomplete=autocomplete;x.required=true;return x
  }
  const user=field(t('Login|Логин'),'username','text','username');user.value='admin';user.readOnly=true;
  const pass=field(ready?t('Password|Пароль'):t('New password|Новый пароль'),'password','password',ready?'current-password':'new-password');
  pass.minLength=12;pass.maxLength=256;
  const confirm=ready?null:field(t('Repeat password|Повтори пароль'),'repeat','password','new-password');
  const otp=field('Google Authenticator','code','text','one-time-code');otp.inputMode='numeric';otp.placeholder='000 000';otp.maxLength=7;
  const status=el('p',form);status.setAttribute('role','status');
  const submit=el('button',form,ready?t('Sign in|Войти'):t('Save and sign in|Сохранить и войти'),'primary');submit.type='submit';
  form.onsubmit=async e=>{
   e.preventDefault();if(submit.disabled)return;
   if(confirm&&confirm.value!==pass.value){status.textContent=t('Passwords differ.|Пароли не совпадают.');return}
   const code=otp.value.replace(/\s/g,'');
   if(!/^[0-9]{6}$/.test(code)){status.textContent=t('Enter six digits.|Введи шесть цифр.');return}
   submit.disabled=true;status.textContent=t('Checking…|Проверяю…');
   try{
    token=(await api('owner-login',{username:user.value,password:pass.value,code,setup:setupKey})).token;
    setupKey=null;form.reset();await init()
   }catch(err){
    otp.value='';status.textContent=err.status===409?t('Use a fresh code.|Дождись нового кода.'):err.status===429?t('Try in one minute.|Повтори через минуту.'):err.status===403?t('Open your private setup link.|Открой личную ссылку настройки.'):err.status===401?t('Check password and code.|Проверь пароль и код.'):t('Connection error. Try again.|Ошибка соединения. Повтори попытку.');
   }finally{submit.disabled=false}
  }
 }catch{note.textContent=t('Connection error|Ошибка соединения');btn(a,t('Retry|Повторить'),login)}
}
function login(){
 videoCleanup.splice(0).forEach(fn=>fn());
 panel.replaceChildren();nav.replaceChildren();
 const hero=div(panel,'card hero'),a=div(hero,'');
 if(ownerMode){
  el('p',a,'ELUZ1UM   /   ADMIN','over');
  el('h1',a,t('Site management|Управление сайтом'));
  ownerAccess(a);
  const logo=el('img',div(hero,'orb'));logo.src='../account/logo.svg';logo.alt='';
  return
 }
 el('p',a,'ELUZ1UM   /   STUDIO','over');el('h1',a,account);
 el('p',a,t('Save projects and follow your requests. Sign in with a passkey on your device.|Сохраняй проекты и следи за заявками. Вход по ключу доступа на устройстве.|Projekte speichern und Anfragen verfolgen. Mit Passkey anmelden.|Enregistrez vos projets et suivez vos demandes avec une clé d’accès.|Guarda proyectos y sigue tus solicitudes con una clave de acceso.|Salve projetos e acompanhe pedidos com uma chave de acesso.|用通行密钥登录，收藏项目并跟踪请求。'));
 const actions=row(a);
 btn(actions,t('Sign in|Войти|Anmelden|Connexion|Entrar|Entrar|登录'),()=>auth('login'),'primary');
 btn(actions,t('Create account|Создать аккаунт|Registrieren|Créer un compte|Crear cuenta|Criar conta|创建账户'),()=>auth('new'));
 el('small',a,t('Keep your passkey. No email recovery.|Сохрани ключ доступа. Восстановления по почте нет.|Passkey behalten. Kein E-Mail-Reset.|Conservez votre clé. Pas de récupération par e-mail.|Conserva la clave. Sin recuperación por correo.|Guarde a chave. Sem recuperação por e-mail.|请保管通行密钥，无法通过邮件恢复。'));
 const icon=el('img',div(hero,'orb'));icon.src='./logo.svg';icon.alt=''
}
function projectsPage(){
 const items=card(panel);
 el('h2',items,t('Project shelf|Мои проекты|Projekte|Projets|Proyectos|Projetos|项目收藏')+' · '+me.prefs.length+'/4');
 for(const k of Object.keys(projects).sort((a,b)=>Number(me.prefs.includes(b))-Number(me.prefs.includes(a)))){
  const line=div(items,'row list'),p=div(line,'project'),img=el('img',p);img.src='icons/'+k+(k==='lira'?'.svg':'.png');img.alt='';
  const link=el('a',p,projects[k]+' ↗');link.href=base+k+'/#demo';link.target='_blank';link.rel='noopener';
  const has=me.prefs.includes(k);
  btn(line,has?'★ '+remove:'☆ '+save,async()=>{
   const prefs=has?me.prefs.filter(x=>x!==k):[...me.prefs,k];
   await api('save',{prefs});me.prefs=prefs;render()
  },has?'primary':'')
 }
 const a=card(panel);el('h2',a,t('Account|Аккаунт|Konto|Compte|Cuenta|Conta|账户'));
 if(!me.owner)btn(a,t('Delete account|Удалить аккаунт|Konto löschen|Supprimer le compte|Eliminar cuenta|Excluir conta|删除账户'),async()=>{
  if(confirm(t('Permanently delete this account, requests and saved projects?|Навсегда удалить аккаунт, заявки и избранное?|Konto und Daten löschen?|Supprimer le compte et les données ?|¿Eliminar cuenta y datos?|Excluir conta e dados?|永久删除账户和数据？'))){await api('delete',{});location.reload()}
 },'danger')
}
function requests(owner){
 if(!owner){
  const a=card(panel);el('h2',a,t('Discuss a project|Обсудить проект|Projekt besprechen|Parler du projet|Hablar del proyecto|Falar do projeto|讨论项目'));
  el('small',a,t('Replies appear here. No passwords or sensitive data.|Ответы появятся здесь. Не указывай пароли и личные данные.|Antworten hier. Keine sensiblen Daten.|Réponses ici. Aucune donnée sensible.|Respuestas aquí. Sin datos sensibles.|Respostas aqui. Sem dados sensíveis.|在此查看回复。请勿提交敏感数据。'));
  const input=el('textarea',a);input.maxLength=1200;input.setAttribute('aria-label',a.firstChild.textContent);
  btn(a,t('Send request|Отправить заявку|Anfragen|Envoyer|Enviar|Enviar|发送'),async()=>{if(!input.value.trim())return input.focus();await api('request',{body:input.value});await init()},'primary')
 }
 const arr=owner?admin.inbox:me.requests;
 if(!arr.length)el('p',card(panel),t('No requests yet|Заявок пока нет|Noch keine Anfragen|Aucune demande|Sin solicitudes|Sem pedidos|暂无请求'));
 for(const item of arr){
  const a=card(panel);el('p',a,statusNames[item.status]+' · '+new Date(item.created*1000).toLocaleDateString(lang),'over');
  el('p',a,item.body);
  if(!owner){if(item.reply){el('b',a,'eluZ1uM');el('p',a,item.reply)}continue}
  const reply=el('textarea',a);reply.value=item.reply;reply.maxLength=1200;reply.setAttribute('aria-label','Reply');
  const line=row(a),status=select(line,statusNames,item.status,'Status');
  btn(line,save,async()=>{await api('reply',{id:item.id,status:+status.value,reply:reply.value});await init();toast(saved)},'primary')
 }
}
function insights(){
 const line=row(panel);
 for(const n of [7,30])btn(line,n+t(' days| дней| Tage| jours| días| dias|天'),async()=>{days=n;await init()},days===n?'primary':'');
 btn(line,'↓ CSV',()=>{
  const file=new Blob(['day,event,subject,language,hits\n'+admin.stats.map(v=>[v.day,v.event,v.subject,v.lang,v.hits].join(',')).join('\n')],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='studio-'+days+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 });
 const total=(ev,field,val)=>admin.stats.filter(v=>v.event===ev&&(!field||v[field]===val)).reduce((acc,v)=>acc+v.hits,0);
 const graph=card(panel);el('h2',graph,labels.view+' · '+total('view'));
 const counts=Array.from({length:days},(_,i)=>new Date(Date.now()-(days-1-i)*86400000).toISOString().slice(0,10));
 const bars=div(graph,'bars'),max=Math.max(1,...counts.map(d=>total('view','day',d)));
 const caption=el('small',graph,counts[0]+' — '+counts.at(-1)+' UTC');
 for(const date of counts){const n=total('view','day',date),bar=el('i',bars,'',n?'':'zero');bar.style.setProperty('--h',n/max*100+'%');bar.title=date+' · '+n;bar.tabIndex=0;bar.onfocus=bar.onpointerenter=()=>caption.textContent=bar.title}
 const grid=div(panel,'grid');
 for(const k of ['demo','contact','account','members']){
  const c=card(grid);el('small',c,labels[k]||t('Accounts · total|Аккаунты · всего'));el('strong',c,k==='members'?admin.members:total(k))
 }
 for(const [ev,field] of [['demo','subject'],['view','lang'],['contact','subject']]){
  const c=card(panel);el('h2',c,labels[ev]+(field==='lang'?' / '+t('Language|Язык'):''));
  for(const k of (field==='lang'?[...locales]:ev==='demo'?Object.keys(projects):['email','linkedin','tiktok','x']).sort((a,b)=>total(ev,field,b)-total(ev,field,a))){
   const l=div(c,'row list');el('span',l,projects[k]||k.toUpperCase());el('b',l,total(ev,field,k))
  }
 }
}
function editor(){
 const c=card(panel),line=row(c),locale=select(line,Object.fromEntries(locales.map(k=>[k,k.toUpperCase()])),lang,'Language');
 const field=select(line,{'intro.body':t('Intro|Вступление'),pitch:t('Contact|Контакты'),...Object.fromEntries(Object.entries(projects).map(([k,v])=>['copy.'+k,v]))},'intro.body','Field');
 const area=el('textarea',c);area.setAttribute('aria-label','Text');area.maxLength=1400;
 let version;
 function load(){const v=admin.content.find(x=>x.field===field.value&&x.lang===locale.value);area.value=v?.value||'';version=v?.version||0}
 locale.onchange=field.onchange=load;load();
 el('p',c,t('Overrides the live homepage. Publish an empty field to restore the original.|Меняет текст на главной странице. Публикация пустого поля вернёт исходный текст.'));
 el('p',c,'','card');const preview=c.lastChild;area.oninput=()=>preview.textContent=area.value;area.oninput();
 field.onchange=locale.onchange=()=>{load();area.oninput()};
 btn(c,t('Publish|Опубликовать'),async()=>{
  if(!confirm(locale.value.toUpperCase()+' · '+field.selectedOptions[0].textContent+' — '+t('Publish now?|Опубликовать сейчас?')))return;
  await api('edit',{field:field.value,lang:locale.value,value:area.value,version});admin=await api('admin?days='+days);load();toast(saved)
 },'primary')
}
const videoBase='https://eluz1um-video.mechanic-inverness.workers.dev/';
async function videoPanel(){
 const box=card(panel);
 el('p',box,t('One MP4 per app for all languages. Up to 60 seconds and 25 MiB. Use H.264 for compatibility.|Один MP4 для каждого приложения на всех языках. До 60 секунд и 25 МиБ. Лучше использовать H.264.'));
 const state=el('p',box,t('Connecting…|Подключение…'));
 const list=div(box);
 let items;
 try{
  const response=await fetch(videoBase,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error();
  items=await response.json();
 }catch{state.textContent=t('Video storage unavailable. Try Refresh.|Хранилище видео недоступно. Нажмите «Обновить».');return}
 state.remove();
 for(const [key,name] of Object.entries(projects)){
  const c=card(list);
  let previewUrl,sequence=0;
  const release=()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null};
  if(!box.isConnected)return;
  videoCleanup.push(()=>{sequence++;release()});
  function draw(message=''){
   sequence++;release();c.replaceChildren();
   el('h2',c,name);
   const live=items[key];
   const player=el('video',c);
   player.controls=true;player.playsInline=true;player.preload='none';player.hidden=!live;
   player.style.cssText='width:100%;max-height:320px;background:#111;border-radius:12px';
   if(live)player.src=videoBase+key+'?v='+live.version;
   const info=el('p',c,message||(live?t('Published|Опубликовано'):t('No video|Видео нет')));
   info.setAttribute('role','status');
   const input=el('input',c);input.type='file';input.accept='video/mp4,.mp4';input.setAttribute('aria-label',name+' MP4');
   const actions=row(c);
   async function change(remove){
    const file=input.files[0];
    if(!remove&&(!file||validated!==file))return;
    if(!confirm(name+' — '+(remove?t('Remove video?|Удалить видео?'):t('Publish this video?|Опубликовать это видео?'))))return;

    input.disabled=upload.disabled=true;if(del)del.disabled=true;
    info.textContent=t('Saving…|Сохранение…');
    try{
     const res=await fetch(videoBase+key,{method:remove?'DELETE':'PUT',headers:{Authorization:'Bearer '+token,...(remove?{}:{'Content-Type':'video/mp4'})},body:remove?undefined:file,signal:AbortSignal.timeout(120000),redirect:'error',credentials:'omit'});
     if(!res.ok)throw res;
     items[key]=await res.json();
     draw(t('Saved. Updates can take a minute.|Сохранено. Обновление может занять минуту.'));
    }catch(e){
     info.textContent=e.status===403?t('Sign in again.|Войдите повторно.'):e.status===422?t('Use a standard MP4 up to 60 seconds.|Нужен обычный MP4 до 60 секунд.'):t('Could not confirm the change. Refresh and check.|Не удалось подтвердить изменение. Обновите и проверьте.');
     input.disabled=false;upload.disabled=!validated;if(del)del.disabled=false;
    }
   }
   let validated=null;
   const upload=btn(actions,live?t('Replace|Заменить'):t('Publish|Опубликовать'),()=>change(false),'primary');
   upload.disabled=true;
   const del=live?btn(actions,t('Remove published video|Удалить опубликованное видео'),()=>change(true)):null;
   input.onchange=()=>{
    const file=input.files[0],id=++sequence;
    validated=null;upload.disabled=true;
    if(!file)return draw();
    if(!/\.mp4$/i.test(file.name)||file.size>25*1024*1024||!file.size)return draw(t('Select an MP4 up to 25 MiB.|Выберите MP4 до 25 МиБ.'));
    release();previewUrl=URL.createObjectURL(file);
    const probe=document.createElement('video');
    info.textContent=t('Checking…|Проверка…');
    const fail=()=>{if(id===sequence)draw(t('Cannot read video or longer than 60 seconds.|Видео не читается или длится больше 60 секунд.'))};
    const timer=setTimeout(fail,15000);
    probe.onerror=()=>{clearTimeout(timer);fail()};
    probe.onloadedmetadata=()=>{
     clearTimeout(timer);
     if(id!==sequence)return;
     if(!(probe.duration>0&&probe.duration<=60&&probe.videoWidth))return fail();
     validated=file;player.hidden=false;player.src=previewUrl;
     info.textContent=t('Preview|Предпросмотр')+' · '+probe.duration.toFixed(1)+' s';
     upload.disabled=false;
    };
    probe.preload='metadata';probe.src=previewUrl;
   };
  }
  draw();
 }
}
let videoCleanup=[];

function render(){
 videoCleanup.splice(0).forEach(fn=>fn());
 nav.replaceChildren();panel.replaceChildren();
 const pages=ownerMode?{}:{projects:[account,projectsPage],requests:[t('My requests|Мои заявки|Anfragen|Demandes|Solicitudes|Pedidos|我的请求'),()=>requests(false)]};
 if(ownerMode&&me.owner)Object.assign(pages,{stats:[t('Analytics|Аналитика'),insights],videos:[t('Videos|Видео'),videoPanel],inbox:[t('Inbox|Входящие')+' · '+admin.inbox.filter(v=>!v.status).length,()=>requests(true)],edit:[t('Site editor|Редактор сайта'),editor]});
 if(!pages[page])page=ownerMode?'stats':'projects';
 for(const [k,[title]] of Object.entries(pages))btn(nav,title,()=>{page=k;render()}).setAttribute('aria-current',String(k===page));
 if(ownerMode)btn(nav,t('Refresh|Обновить'),init);
 btn(nav,t('Sign out|Выйти|Abmelden|Déconnexion|Salir|Sair|退出'),async()=>{await api('logout',{});location.reload()});
 el('p',panel,ownerMode?'ELUZ1UM   /   ADMIN':'ELUZ1UM   /   STUDIO','over');el('h1',panel,pages[page][0]);pages[page][1]()
}
async function init(){
 try{me=await api('me');if(ownerMode&&!me.owner){token=null;me=null;login();return error({status:403})}if(ownerMode)admin=await api('admin?days='+days);render()}
 catch(e){if(e.status===401){me=null;admin=null;login()}else{login();error(e)}}
}
login()
