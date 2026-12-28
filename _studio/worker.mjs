import {TOTP} from 'otpauth';
import {timingSafeEqual} from 'node:crypto';
import {generateRegistrationOptions as create, generateAuthenticationOptions as sign,verifyRegistrationResponse as added,verifyAuthenticationResponse as signed} from '@simplewebauthn/server';
const site='https://eluz1um.github.io';
const projects=['helmavio','scribnox','lira','pushup'];
const fields=['intro.body','pitch',...projects.map(k=>'copy.'+k)];
const languages=['en','ru','es','de','fr','pt','zh'];
const hash=async x=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))).toString('hex');
const id=()=>crypto.randomUUID();
const fail=(status=400)=>{throw new Response(null,{status})};
const json=val=>Response.json(val);

const valid=(str,n)=>typeof str==='string'&&str.trim().length>0&&str.length<=n;
async function route(req,env,url){
 const q=(sql,...args)=>env.DB.prepare(sql).bind(...args);
 const path=url.pathname;
 const origin=req.headers.get('Origin');
 const local=['localhost','127.0.0.1'].includes(url.hostname);
 if(!path.startsWith('/api/'))return local?env.ASSETS.fetch(req):fail(404);
 const trusted=local?url.origin:site;
 if(req.method==='OPTIONS')return new Response(null,{status:204});
 if(!local&&origin!==trusted)fail(403);
 const rpID=new URL(trusted).hostname;
 const pub=['/api/content','/api/count'].includes(path);
 if(!pub&&req.method!=='GET'&&origin!==trusted)fail(403);
 if(pub&&origin!==site&&!(local&&/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)))fail(403);
 const post=req.method==='POST';
 if(!post&&req.method!=='GET')fail(405);
 if(post&&(!req.headers.get('content-type')?.startsWith('application/json')&&!pub))fail(415);
 if(post&&!(await env.LIMIT.limit({key:(req.headers.get('CF-Connecting-IP')||'local')+':'+(pub?'track':'account')})).success)fail(429);
 let input={};
 if(post){
  if(Number(req.headers.get('Content-Length')??99999)>24576)fail(413);
  try{input=await req.json()}catch{fail()}
  if(!input||typeof input!=='object')fail();
 }
 const lang=post?input.lang:url.searchParams.get('lang');
 if(pub&&!languages.includes(lang))fail();
 if(path==='/api/content'&&!post)return json(Object.fromEntries((await q('SELECT field,value FROM content WHERE lang=?',lang).all()).results.map(r=>[r.field,r.value])));
 if(path==='/api/count'&&post){
  const {event,subject}=input;
  const allowed={view:['home','labs','about','legal',...projects],demo:projects,contact:['email','linkedin','tiktok','x'],account:['login']};
  if(!Object.hasOwn(allowed,event)||!allowed[event].includes(subject))fail();
  await q("INSERT INTO totals VALUES(date('now'),?,?,?,1) ON CONFLICT(day,event,subject,lang) DO UPDATE SET hits=hits+1",event,subject,lang).run();
  return json(true);
 }
 if(path==='/api/owner-status'&&!post)return json({ready:!!await q('SELECT 1 FROM members WHERE owner=1').first()});
 if(path==='/api/owner-login'&&post){
  if(!env.ADMIN_AUTH)fail(503);
  const ip=req.headers.get('CF-Connecting-IP')||'local';
  if(!(await env.AUTH_LIMIT.limit({key:ip})).success)fail(429);
  const {username,password,code,setup}=input;
  if(username!=='admin'||!valid(password,256)||password.length<12||typeof code!=='string'||!/^\d{6}$/.test(code))fail(401);
  const config=JSON.parse(atob(env.ADMIN_AUTH));
  const owner=await q('SELECT id,pub,counter FROM members WHERE owner=1').first();
  if(!owner&&(!valid(setup,128)||await hash(setup)!==config.setupHash))fail(403);
  if(owner&&setup)fail(409);
  const now=Date.now();
  const drift=new TOTP({secret:config.secret}).validate({token:code,window:1,timestamp:now});
  if(drift===null)fail(401);
  const step=Math.floor(now/30000)+drift;
  if(owner&&step<=owner.counter)fail(409);
  const member=owner?.id||id(),enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  const digest=Buffer.from(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(config.pepper+member),iterations:100000},key,256));
  if(owner){
   if(!timingSafeEqual(digest,Buffer.from(owner.pub,'hex')))fail(401);
   if(!(await q('UPDATE members SET counter=? WHERE id=? AND counter<?',step,member,step).run()).meta.changes)fail(409);
  }else{
   if(!(await q("INSERT OR IGNORE INTO members(id,credential,pub,counter,owner) VALUES(?,'admin-password',?,?,1)",member,digest.toString('hex'),step).run()).meta.changes)fail(409);
  }
  const token=id()+id();
  await q('INSERT INTO sessions VALUES(?,?,unixepoch()+28800)',await hash(token),member).run();
  return json({token});
 }
 if(path==='/api/options'&&post){
  const {kind}=input;if(!['new','login'].includes(kind))fail(403);
  const ticket=id();
  const opts=kind==='new'?await create({rpID,rpName:'eluZ1uM Studio',userName:'Studio '+ticket.slice(0,8),userID:new TextEncoder().encode(ticket),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}}):await sign({rpID,userVerification:'required'});
  await q('INSERT INTO tickets VALUES(?,?,?,unixepoch()+180)',ticket,kind,opts.challenge).run();
  return json({ticket,opts});
 }
 if(path==='/api/verify'&&post){
  const {ticket,response}=input;if(!valid(ticket,36)||!valid(response?.id,1600))fail();
  const t=await q("DELETE FROM tickets WHERE kind!='setup' AND id=? AND expires>unixepoch() RETURNING *",ticket).first();
  if(!t||!['new','login'].includes(t.kind))fail(401);
  const args={response,expectedChallenge:t.challenge,expectedOrigin:trusted,expectedRPID:rpID,requireUserVerification:true};
  let member=ticket;
  if(t.kind==='new'){
   const v=await added(args).catch(()=>null);if(!v?.verified)fail(401);
   const c=v.registrationInfo.credential;
   await q('INSERT INTO members(id,credential,pub,counter,owner) VALUES(?,?,?,?,?)',ticket,c.id,Buffer.from(c.publicKey).toString('base64'),c.counter,0).run();
  }else{
   const a=await q('SELECT * FROM members WHERE owner=0 AND credential=?',response.id).first();if(!a)fail(401);

   const v=await signed({...args,credential:{id:a.credential,publicKey:Uint8Array.from(Buffer.from(a.pub,'base64')),counter:a.counter}}).catch(()=>null);
   if(!v?.verified)fail(401);
   member=a.id;
   await q('UPDATE members SET counter=max(counter,?) WHERE id=?',v.authenticationInfo.newCounter,member).run();
  }
  const token=id()+id();
  await q('INSERT INTO sessions VALUES(?,?,unixepoch()+28800)',await hash(token),member).run();
  return json({token});
 }
 const token=await hash(req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1]||'');
 const me=await q('SELECT m.id,m.owner,m.prefs FROM sessions s JOIN members m ON s.member=m.id WHERE token=? AND expires>unixepoch()',token).first();
 if(!me)fail(401);
 if(path==='/api/me'&&!post)return json({...me,prefs:JSON.parse(me.prefs),requests:(await q('SELECT id,body,reply,status,created FROM requests WHERE member=? ORDER BY created DESC',me.id).all()).results});
 if(path==='/api/logout'&&post){await q('DELETE FROM sessions WHERE token=?',token).run();return json(true)}
 if(path==='/api/delete'&&post&&!me.owner){await q('DELETE FROM members WHERE id=? AND owner=0',me.id).run();return json(true)}
 if(path==='/api/save'&&post){
  if(!Array.isArray(input.prefs)||input.prefs.length>4||!input.prefs.every(x=>projects.includes(x)))fail();
  await q('UPDATE members SET prefs=? WHERE id=?',JSON.stringify([...new Set(input.prefs)]),me.id).run();return json(true)
 }
 if(path==='/api/request'&&post){
  if(!valid(input.body,1200))fail();
  const a=await q('INSERT INTO requests(id,member,body) SELECT ?,?,? WHERE (SELECT count(*) FROM requests WHERE member=?)<20',id(),me.id,input.body.trim(),me.id).run();
  if(!a.meta.changes)fail(429);return json(true)
 }
 if(!me.owner)fail(403);
 if(path==='/api/admin'&&!post){
  const days=url.searchParams.get('days')==='30'?30:7;
  const rows=await env.DB.batch([q("SELECT * FROM totals WHERE day>=date('now',?) ORDER BY day",(1-days)+' days'),q('SELECT count(*) AS n FROM members'),q('SELECT id,body,status,reply,created FROM requests ORDER BY status,created DESC LIMIT 300'),q('SELECT * FROM content')]);
  return json({days,stats:rows[0].results,members:rows[1].results[0].n,inbox:rows[2].results,content:rows[3].results});
 }
 if(path==='/api/reply'&&post){
  if(!valid(input.id,36)||![0,1,2].includes(input.status)||typeof input.reply!=='string'||input.reply.length>1200)fail();
  if(!(await q('UPDATE requests SET status=?,reply=? WHERE id=?',input.status,input.reply,input.id).run()).meta.changes)fail(404);
  return json(true);
 }
 if(path==='/api/edit'&&post){
  const {field,value,version}=input;
  if(!languages.includes(lang)||!fields.includes(field)||typeof value!=='string'||value.length>1400||!Number.isInteger(version))fail();
  const r=await q('INSERT INTO content VALUES(?,?,?,1) ON CONFLICT(lang,field) DO UPDATE SET value=excluded.value,version=content.version+1 WHERE content.version=?',lang,field,value.trim(),version).run();
  if(!r.meta.changes)fail(409);return json(true)
 }
 fail(404);
}
export default {
 async fetch(req,env){
  const url=new URL(req.url);let r;
  try{r=await route(req,env,url)}catch(e){r=e instanceof Response?e:new Response(null,{status:500})}
  const out=new Response(r.body,r),h=out.headers;
  h.set('Cache-Control','no-store');h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','no-referrer');
  h.set('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
  if(url.pathname.startsWith('/api/')){
   h.set('Access-Control-Allow-Headers','content-type,authorization');
   h.set('Access-Control-Allow-Methods','GET,POST,OPTIONS');
   h.set('Access-Control-Allow-Origin',url.hostname==='localhost'?req.headers.get('origin')||site:site);
   h.set('Vary','Origin');
  }
  return out
 },
 async scheduled(_,env){await env.DB.batch(['DELETE FROM tickets WHERE expires<=unixepoch()','DELETE FROM sessions WHERE expires<=unixepoch()', "DELETE FROM totals WHERE day<date('now','-89 days')"].map(s=>env.DB.prepare(s)))}
};
