from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os,threading
os.chdir('..')
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
sv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=sv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(sv.server_port)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 t=b.new_page(reduced_motion='reduce')
 t.route('https://**/*',lambda r:r.abort())
 t.on('pageerror',lambda err:print(str(err)))
 for lang in ['en','ru','fr','es','de','zh','pt']:
  t.goto(url+('/?lang=en' if lang=='en' else '/'+lang+'/'))
  t.wait_for_load_state('networkidle');print(lang,t.url,t.title());t.evaluate('document.fonts.ready')
  assert t.locator('.nav-in').count()
  for w in [320,375,412,768,981,1060,1120,1191,1321,1440]:
   t.set_viewport_size({'width':w,'height':850})
   fit=t.evaluate("""()=>{const h=document.querySelector('.nav-in');return h.scrollWidth<=h.clientWidth+1 && document.querySelector('.account-entry').getBoundingClientRect().right<=innerWidth&&document.querySelector('.account-entry').href.endsWith('?lang='+document.documentElement.lang)}""")
   assert fit,(lang,w)
   assert t.locator('.nav-in .account-entry').count()==0
   assert t.locator('footer .account-entry').count()==1
   assert t.locator('.nav-in .studio-orbit').count()==1
  if lang=='ru':
   t.screenshot(path='../../work/homeaccount.png')
   t.emulate_media(reduced_motion='no-preference')
   assert t.locator('.brand .studio-orbit').evaluate("e=>e.getAnimations({subtree:true}).length>=2")
   t.set_viewport_size({'width':375,'height':810})
   t.wait_for_timeout(1500)
   t.screenshot(path='../../work/orbit-small.png')
   t.emulate_media(reduced_motion='reduce')
   t.locator('.account-entry').click()
   t.get_by_text('Создать аккаунт').wait_for(timeout=3000)
   t.screenshot(path='../../work/loginru.png')
 print('checked')
 b.close()
sv.shutdown()
