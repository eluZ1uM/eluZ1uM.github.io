"""Run from project root after build-ru.mjs. Requires Playwright Chromium and ffmpeg."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from concurrent.futures import ThreadPoolExecutor
import subprocess,os,sys,tempfile
def encode(frames,out):
    with tempfile.TemporaryDirectory() as tmp:
        for i,data in enumerate(frames):
            Path(tmp,str(i)+'.png').write_bytes(data)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','1/2','-i',tmp+'/%d.png','-vf','fps=12,format=yuv420p','-c:v','libx264','-threads','2','-crf','19','-movflags','+faststart',out],check=True)
actions={'lira':['raw','half','mixed'],'helmavio':['mission','simulate','approve'],'scribnox':['night','next','paper'],'pushup':['start','hit','hit']}
with sync_playwright() as pw, ThreadPoolExecutor(2) as pool:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=browser.new_page(viewport={'width':1200,'height':630},color_scheme='dark',reduced_motion='reduce')
    p.route('https://**',lambda route:route.abort())
    jobs=[]
    for lang in sys.argv[1:] or 'ru fr es de pt zh'.split():
        for page in [*actions,'studio','about','labs']:
            path=Path(lang,'' if page=='studio' else page,'index.html')
            p.goto(path.resolve().as_uri(),wait_until='domcontentloaded')
            p.add_style_tag(content="""header,footer,.film,.cta,.back,.skip,.account-entry{display:none!important}
            body{margin:0!important;overflow:hidden!important;background:radial-gradient(ellipse at 90% 20%,#262141,#0c0c14 75%)!important}
            .reveal{opacity:1!important;transform:none!important}
            h1{font-size:58px!important}h2{font-size:39px!important}""")
            p.evaluate("""() => {
              let h=document.querySelector('h1').innerText;
              let img=document.querySelector('.screen img,.labhero img:not([data-badge]),main img:not([data-badge])');
              let subtitle=document.querySelector('#demo h2')?.innerText || (document.querySelector('main p')?.innerText||'');
              let el=document.createElement('div');el.id='poster';
              el.style='position:fixed;inset:0;display:flex;align-items:center;justify-content:space-between;padding:68px;gap:36px;z-index:9999;background:radial-gradient(ellipse at 85% 30%,#30284e,#0c0c14 78%);color:white';
              let copy=document.createElement('div');copy.style='flex:1';
              copy.innerHTML='<b style="color:#b6a5ff;font-size:24px">eluZ1uM Technologies</b><h1 style="margin:28px 0;line-height:1.1"></h1><div style="font-size:26px;color:#c1c2d9"></div>';
              copy.children[1].innerText=h;copy.lastChild.innerText=subtitle.length<100?subtitle:'';
              el.append(copy);
              if(!img||img.naturalWidth<180) img=document.querySelector('.brand img');
              const pic=new Image();pic.src=img.src;pic.style='width:'+(img.closest('.brand')?'290':'525')+'px;max-height:455px;object-fit:contain;border-radius:18px';
              el.append(pic);document.body.append(el);
              return pic.decode().then(()=>document.fonts.ready).then(()=>{if(copy.scrollHeight>590)throw Error(h)});
            }""")
            p.screenshot(path='assets/og/'+page+'-'+lang+'.jpg',quality=87)
            if page not in actions:continue
            p.evaluate("""() => {
              const demo=document.querySelector('#demo');
              document.body.replaceChildren(demo);
              demo.style='position:absolute;left:50%;top:50%;margin:0;width:1080px;padding:0;transform-origin:center';
              demo.style.transform='translate(-50%,-50%) scale('+Math.min(1,590/(demo.offsetHeight+100))+')';
            }""")
            frames=[]
            for step in [None,*actions[page]]:
                if step=='mission':p.locator('#agents select').select_option(index=1)
                elif step=='hit':p.evaluate("document.querySelector('.arena .active')?.click()")
                elif step:p.evaluate("s=>document.querySelector('[data-action='+s+']').click()",step)
                p.evaluate("""()=>{const d=document.querySelector('#demo');d.style.transform='translate(-50%,-50%) scale('+Math.min(1,580/d.offsetHeight)+')'}""")
                frames.append(p.screenshot())
            jobs.append(pool.submit(encode,frames,'assets/films/'+page+'-'+lang+'.mp4'))
            print(lang,page,flush=True)
    for job in jobs:job.result()
    browser.close()
