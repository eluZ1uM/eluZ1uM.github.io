// Cloudflare bindings: VIDEOS (KV), AUTH (service: eluz1um-account).
const site='https://eluz1um.github.io';
const apps=['lira','scribnox','helmavio','pushup'];
const limit=25*1024*1024;
const reject=status=>{throw new Response(null,{status})};

// Accept self-contained, non-fragmented MP4 with a normal movie timeline.
function validateMP4(bytes){
 const d=new DataView(bytes);
 const u=i=>d.getUint32(i);
 const type=i=>String.fromCharCode(...new Uint8Array(bytes,i,4));
 let count=0;
 function boxes(start,end){
  const result=[];
  while(start<end){
   if(++count>4096||end-start<8)reject(422);
   let size=u(start),header=8;
   if(size===1){
    if(end-start<16||u(start+8))reject(422);
    size=u(start+12);header=16;
   }else if(!size)size=end-start;
   if(size<header||size>end-start)reject(422);
   result.push({name:type(start+4),start:start+header,end:start+size});
   start+=size;
  }
  return result;
 }
 function one(list,name){
  const items=list.filter(b=>b.name===name);
  if(items.length!==1)reject(422);
  return items[0];
 }
 function time(box,track=false){
  const {start,end}=box;
  if(end-start<4)reject(422);
  const v=d.getUint8(start);
  const offset=start+(v?20:12)+(track?8:4);
  if(v>1||end-offset<(v?8:4))reject(422);
  const ticks=v?Number(d.getBigUint64(offset)):u(offset);
  const scale=track?movie.scale:u(offset-4);
  if(!scale||!ticks||ticks>60*scale)reject(422);
  return {ticks,scale};
 }
 const root=boxes(0,bytes.byteLength);
 if(root[0]?.name!=='ftyp'||root.some(b=>b.name==='moof')||!root.some(b=>b.name==='mdat'&&b.end>b.start))reject(422);
 const moov=one(root,'moov'),children=boxes(moov.start,moov.end);
 if(children.some(b=>b.name==='mvex'))reject(422);
 const movie=time(one(children,'mvhd'));
 let video=false;
 for(const tr of children.filter(b=>b.name==='trak')){
  const parts=boxes(tr.start,tr.end);
  time(one(parts,'tkhd'),true);
  const m=one(parts,'mdia'),media=boxes(m.start,m.end),handler=one(media,'hdlr');
  if(handler.end-handler.start<12)reject(422);
  if(type(handler.start+8)==='vide')video=true;
 }
 if(!video)reject(422);
 return movie.ticks/movie.scale;
}

async function route(req,env){
 const {pathname}=new URL(req.url),key=pathname.slice(1),method=req.method;
 if(method==='OPTIONS')return new Response(null,{status:204});
 if(method==='GET'&&pathname==='/'){
  const {keys}=await env.VIDEOS.list();
  return Response.json(Object.fromEntries(keys.filter(k=>apps.includes(k.name)).map(k=>[k.name,k.metadata])));
 }
 if(!apps.includes(key))reject(404);
 if(method==='GET'||method==='HEAD'){
  const file=await env.VIDEOS.get(key,'arrayBuffer');
  if(!file)reject(404);
  let start=0,end=file.byteLength-1,status=200;
  const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
  const range=req.headers.get('Range');
  if(range&&method==='GET'){
   const m=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!m||(!m[1]&&!m[2]))reject(416);
   if(!m[1])start=Math.max(0,file.byteLength-Number(m[2]));
   else {start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
   if(start>end)reject(416);
   status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+file.byteLength;
  }
  headers['Content-Length']=String(end-start+1);
  return new Response(method==='HEAD'?null:status===206?file.slice(start,end+1):file,{status,headers});
 }
 if(!['PUT','DELETE'].includes(method))reject(405);
 const authorization=req.headers.get('Authorization');
 if(req.headers.get('Origin')!==site||!authorization)reject(403);
 const check=await env.AUTH.fetch('https://eluz1um-account.mechanic-inverness.workers.dev/api/me',{headers:{Origin:site,Authorization:authorization},redirect:'manual'});
 if(!check.ok||!(await check.json()).owner)reject(403);
 if(method==='DELETE'){await env.VIDEOS.delete(key);return Response.json(null)}
 if(req.headers.get('Content-Type')!=='video/mp4')reject(415);
 const length=Number(req.headers.get('Content-Length'));
 if(!length||length>limit)reject(413);
 const bytes=await req.arrayBuffer();
 if(bytes.byteLength!==length)reject(413);
 const metadata={seconds:validateMP4(bytes),version:crypto.randomUUID()};
 await env.VIDEOS.put(key,bytes,{metadata});
 return Response.json(metadata);
}
export default {async fetch(req,env){
 let res;
 try{res=await route(req,env)}catch(e){res=e instanceof Response?e:new Response(null,{status:500})}
 res.headers.set('Access-Control-Allow-Origin',site);
 res.headers.set('Access-Control-Allow-Methods','GET, HEAD, PUT, DELETE, OPTIONS');
 res.headers.set('Access-Control-Allow-Headers','Authorization, Content-Type, Range');
 res.headers.set('Cache-Control','no-store');
 return res;
}};
