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
 t.goto(url+'/ru/#products')
 t.set_default_timeout(4500)
 seen=set()
 for width in (390,1380):
  t.set_viewport_size({'width':width,'height':850})
  t.goto(url+'/ru/?portfolio='+str(width)+'#products')
  t.locator('.showcase .next').click()
  t.locator('#helmavio .summary').click()
  for lang in ['en','es','fr','de','pt','zh','ru']:
   t.locator('.language button').click()
   t.locator('.language a[lang='+lang+']').click()
   t.wait_for_selector('html[lang='+lang+']')
   t.wait_for_load_state('load')
   assert t.locator('#helmavio .summary').get_attribute('aria-expanded')=='true'
   assert t.locator('.showcase .caption').get_attribute('href')=='#helmavio'
   assert t.locator('.portfolio-type').inner_text()==t.locator('#helmavio .summary>span').inner_text()
   assert t.locator('.shot-title').count()==10
   assert t.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   seen.add(tuple(t.locator('.project p[data-live]').all_text_contents()))
   print(width,lang,t.locator('.portfolio-type').text_content())
 assert len(seen)==7
 b.close()
sv.shutdown()
