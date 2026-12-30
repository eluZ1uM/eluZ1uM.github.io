// Validate static releases without loading external services.
import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const base='https://eluz1um.github.io';
const sitemap=readFileSync('sitemap.xml','utf8');
const pages=new Map([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([,address])=>{
  const path=new URL(address).pathname;
  return [path,readFileSync('.'+path+'index.html','utf8')];
}));
assert.equal(pages.size,56);
for(const [path,html] of pages){
  const lang=html.match(/<html lang="([^"]+)"/)[1];
  assert(html.includes('rel="canonical" href="'+base+path+'"'),path+' canonical');
  assert.equal([...html.matchAll(/<h1[ >]/g)].length,1,path+' title');
  assert.equal([...html.matchAll(/<link rel="alternate" hreflang=/g)].length,8,path+' alternates');
  assert(html.includes('lang="'+lang+'" hreflang="'+lang+'" href="'+path+'"'),path+' language');
  assert.equal(html.split('aria-current="true"').length,2,path);
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,path+' duplicate IDs');
  for (const [,value] of html.matchAll(/(?:href|src|poster|property="og:image" content)="([^"]+)"/g)){
    const url=new URL(value,base+path);
    if(url.origin!==base||url.pathname.includes('-privacy/'))continue;
    if(url.pathname==='/account/'){assert.equal(url.searchParams.get('lang'),lang);assert(existsSync('account/index.html'));continue}
    if(url.pathname.endsWith('/')){
      assert(pages.has(url.pathname),path+' -> '+value);
      if(url.hash)assert(pages.get(url.pathname).includes('id="'+url.hash.slice(1)+'"'),path+' anchor '+value);
    }else assert(existsSync('.'+url.pathname),path+' asset '+value);
  }
}
console.log(pages.size+' pages validated');

// Each portfolio slide should have its own rendition in every language.
const galleries = ['/', '/ru/', '/es/', '/fr/', '/de/', '/pt/', '/zh/'].map(path => {
  const html = pages.get(path);
  const shots = [...html.matchAll(/<a href="([^"]+)"[^>]*class="photo"><img src="([^"]+)"/g)];
  assert.equal(shots.length,10,path+' gallery size');
  return shots.map(([,href,src])=>{
    assert.equal(href,src,path+' thumbnail link');
    return new URL(src,base+path).pathname;
  });
});
galleries[0].forEach((_,i)=>assert.equal(new Set(galleries.map(g=>g[i])).size,7,'shared gallery image '+i));

// All text-bearing media must follow the page language. New shared icons must
// be explicitly classified so a screenshot cannot silently fall back to English.
const variants=new Map();
for(const [path,html] of pages){
  const lang=html.match(/<html lang="([^"]+)"/)[1];
  const slug=path.split('/').filter(x=>x&&x!==lang)[0]||'studio';
  const suffix=lang==='en'?'':'-'+lang;
  const badge={en:'en-us',ru:'ru',fr:'fr-fr',es:'es-es',de:'de-de',pt:'pt-br',zh:'zh-cn'}[lang];
  const media=[...html.matchAll(/\s(?:src|href|poster|property="og:image" content)="([^"]+\.(?:jpe?g|webp|gif|avif|png|mp4|svg)(?:\?[^"]*)?)"/gi)];
  for(const [,value] of media){
    const url=new URL(value,base+path);
    if(url.host==='get.microsoft.com'){
      assert(url.pathname.startsWith('/images/'+badge+'%20'),path+' store badge');continue;
    }
    const file=url.pathname.replace(/^\/assets\//,'');
    if(/^(?:icons\/[^/]+|logo\.svg|lira\.svg|(?:helmavio|scribnox|pushup)-icon\.png)$/.test(file))continue;
    const valid=file.startsWith('views/'+lang+'-')||
      file==='battle'+suffix+'.svg'||
      file==='films/'+slug+suffix+'.mp4'||
      (lang==='ru'&&/^(?:sx\/(?:dark|light)\.webp|lira-(chief|course|producer)\.png)$/.test(file))||
      (['ru','en'].includes(lang)&&file.startsWith('hm/'+lang+'-'))||
      file==='og/'+slug+(lang==='en'?(['studio','helmavio','scribnox'].includes(slug)?'-en.png':'.png'):suffix+'.jpg');
    assert(valid,path+' media language mismatch: '+file);
    if(file.startsWith('views/')&&file.endsWith('.svg'))
      assert(readFileSync('assets/'+file,'utf8').includes('xml:lang="'+lang+'"'),file);
    if(file.startsWith('films/')||file.startsWith('og/')){
      const key=file.split('/')[0]+'/'+slug;
      if(!variants.has(key))variants.set(key,new Map());
      variants.get(key).set(lang,file);
    }
  }
  if(slug!=='legal')assert(html.includes('property="og:image"'),path+' missing preview');
  if(['helmavio','scribnox','lira','pushup'].includes(slug)){
    assert(html.includes('films/'+slug+suffix+'.mp4'),path+' missing film');
    assert(html.includes('poster="'),path+' missing poster');
  }
}
for(const [key,files] of variants){
  assert.equal(files.size,7,key);
  const seen=[];
  for(const file of files.values()){
    const bytes=readFileSync('assets/'+file);
    assert(bytes.length>1000&&!seen.some(other=>other.equals(bytes)),file+' empty or duplicate');
    seen.push(bytes);
  }
}
console.log('Localized gallery, film, poster, sharing image and Store badge checks passed');
