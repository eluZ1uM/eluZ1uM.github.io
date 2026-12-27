// Private local studio editor. Publishing uses the owner's existing Git login.
import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {execFileSync,spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const token=randomBytes(24).toString('hex');
const read=file=>readFileSync(file,'utf8');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',timeout:60000}).trim();
const fields={
 'intro.tag':'Студия','intro.title':'Заголовок','intro.end':'Вторая строка','intro.body':'О работе',
 'copy.lira':'Lira Studio','copy.helmavio':'Helmavio','copy.scribnox':'Scribnox','copy.pushup':'Pushup Battle',
 'info.0':'Windows','info.1':'Сайты','info.2':'Автоматизация','studio.p':'О студии','pitch':'Контакты','brief':'Текст обращения'
};
const images=['lira-producer.png','lira-chief.png','lira-course.png','sx/light.webp','sx/dark.webp',
 ...['ru','en'].flatMap(lang=>['1-home','2-plan','3-simulation','4-approval'].map(n=>'hm/'+lang+'-'+n+'.webp'))];
const langs=['ru','es','fr','de','pt','zh'];
const translations=()=>Object.fromEntries(langs.map(l=>[l,JSON.parse(read('i18n/'+l+'.json'))]));
const pages=['about','labs','lira','pushup','helmavio','scribnox'];
const paths=[...['',...langs.map(l=>l+'/')].flatMap(prefix=>pages.map(p=>prefix+p+'/index.html')),...langs.flatMap(l=>['i18n/'+l+'.json',l+'/index.html']),'index.html','sitemap.xml',...images.map(i=>'assets/'+i)];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const pattern=k=>new RegExp('(data-i18n="'+k.replaceAll('.','\\.')+'">)([^<]*)');
function form(){
 const home=read('index.html'), dict=translations();
 return Object.entries(fields).map(([k,v])=>{
   const en=home.match(pattern(k))[2];
   return '<fieldset><legend>'+v+'</legend>'+['ru','en',...langs.slice(1)].map(l=>'<label>'+l.toUpperCase()+'<textarea required name="'+l+'-'+k+'">'+(l==='en'?en:dict[l][k])+'</textarea></label>').join('')+'</fieldset>';
 }).join('');
}
function save(data){
 let home=read('index.html');
 const dict=translations();
 for(const k of Object.keys(fields)){
   const pair=['en',...langs].map(l=>escape(data[l+'-'+k].trim()));
   if(pair.some(x=>!x || x.length>1400))throw Error('Проверьте текст полей');
   home=home.replace(pattern(k),(_,prefix)=>prefix+pair[0]);
   langs.forEach((l,i)=>{dict[l][k]=pair[i+1]});
 }
 if(data.image){
   const name=data.file, bytes=Buffer.from(data.image,'base64');
   if(!images.includes(name)||bytes.length>3000000||!(name.endsWith('.png')?
     bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a':bytes.toString('ascii',8,12)==='WEBP' && bytes.toString('ascii',0,4)==='RIFF')) throw Error('Используйте исходный формат PNG или WebP до 3 МБ');
   writeFileSync('assets/'+name,bytes);
 }
 for(const page of pages){
   const file=page+'/index.html';
   let html=read(file);
   for(const k of Object.keys(fields)){
     const text=home.match(pattern(k))[2];
     html=html.replace(pattern(k),(_,prefix)=>prefix+text);
   }
   writeFileSync(file,html);
 }
 writeFileSync('index.html',home);
 for (const l of langs) writeFileSync('i18n/'+l+'.json',JSON.stringify(dict[l],null,2)+'\n');
 execFileSync(process.execPath,['tools/build-ru.mjs']);
 execFileSync(process.execPath,['tools/audit.mjs']);
 return 'Черновик сохранён на компьютере. Проверьте языковые версии.';
}
function publish(){
 if(git('branch','--show-current')!=='main'||git('diff','--cached','--name-only'))throw Error('Нужна ветка main без подготовленных коммитов');
 git('fetch','origin','main');
 if(git('rev-parse','HEAD')!==git('rev-parse','origin/main'))throw Error('История изменилась. Проверьте git status перед отправкой.');
 execFileSync(process.execPath,['tools/audit.mjs']);
 if(!git('diff','--name-only','--',...paths))return 'Нет изменений';
 git('commit','-m','Update multilingual portfolio from studio editor','--',...paths);
 git('push','origin','main');
 return 'Изменения отправлены в GitHub. Дождитесь обновления Pages.';
}
const types={mp3:'audio/mpeg',mp4:'video/mp4',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',png:'image/png'};
const cloud=process.env.CODESPACES==='true';
const hostname=process.env.CODESPACE_NAME;
const domain=process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN||'app.github.dev';
if(cloud && (!/^[a-z0-9-]+$/.test(hostname||'')||domain!=='app.github.dev'))throw Error('Unknown Codespaces host');
let origin;
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Referrer-Policy','no-referrer');
 const fail=(code,text)=>{res.statusCode=code;res.end(text)};
 if(!cloud && 'http://'+req.headers.host!==origin)return fail(403,'Forbidden');
 try{
   if(req.method==='POST'){
     if(req.headers.origin!==origin||req.headers['x-studio']!==token)return fail(403,'Forbidden');
     let body='';
     req.setEncoding('utf8');
     for await(const part of req){body+=part;if(body.length>4500000)return fail(413,'Слишком большой файл')}
     if(req.url==='/save')return res.end(save(JSON.parse(body)));
     if(req.url==='/publish')return res.end(publish());
     return fail(404,'Unknown action');
   }
   if(req.url==='/editor/'+token){
     res.setHeader('Content-Type',types.html);
     res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+token+"'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'");
     return res.end(read('tools/editor.html').replace('<!--fields-->',()=>form()).replace('<!--images-->',images.map(x=>'<option>'+x+'</option>').join('')).replaceAll('STUDIO_KEY',token));
   }
   let path=req.url.split('?')[0].slice(1);
   if(path.endsWith('/'))path+='index.html';
   if(!/^(?:(?:(?:ru|es|fr|de|pt|zh)\/)?(?:(?:about|labs|lira|pushup|legal|helmavio|scribnox)\/)?index\.html|assets\/[\w/-]+\.(?:png|webp|svg|css|js|woff2|mp4|mp3))$/.test(path)||!existsSync(path)||!statSync(path).isFile())return fail(404,'Not found');
   res.setHeader('Content-Type',types[path.split('.').pop()]);
   res.end(readFileSync(path));
 }catch(err){console.error(err.message);fail(400,err.code||err.status?'Ошибка сборки или Git. Проверьте окно редактора и состояние репозитория.':err.message)}
});
server.listen(cloud?4173:0,'127.0.0.1',()=>{
 origin=cloud?'https://'+hostname+'-4173.'+domain:'http://127.0.0.1:'+server.address().port;
 const url=origin+'/editor/'+token;
 console.log(url);
 if(process.platform==='win32'&&!process.argv.includes('--manual'))spawn('explorer.exe',[url],{windowsHide:true});
});
