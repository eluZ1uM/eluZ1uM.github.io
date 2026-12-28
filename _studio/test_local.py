# Local-only E2E. Requires a running local wrangler dev with schema.sql.
from playwright.sync_api import sync_playwright
import sqlite3,pathlib,secrets,hashlib
db=next(f for f in pathlib.Path('.wrangler/state/v3/d1').rglob('*.sqlite') if len(f.stem)>40)
import os
url='http://localhost:'+os.getenv('TEST_PORT','8787')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 def new(admin=False):
  ctx=b.new_context(viewport=dict(width=390,height=844))
  tab=ctx.new_page()
  tab.on('pageerror',lambda e:print('error',str(e)))
  tab.on('response',lambda r:print(r.status,r.url) if r.status>=400 else None)
  tab.set_default_timeout(5500)
  session=ctx.new_cdp_session(tab)
  session.send('WebAuthn.enable')
  session.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'automaticPresenceSimulation':True}})
  tab.route(url+'/admin/**',lambda r:r.fulfill(path='../admin/index.html',content_type='text/html'))
  tab.route(url+'/account/*',lambda r:r.fulfill(path='../account/'+r.request.url.split('?')[0].split('/')[-1]))
  if admin:
   tab.goto(url+'/admin/?lang=en')
   return tab
  tab.goto(url+'/?lang=en')
  tab.get_by_text('Create account').click()
  tab.locator('.project').first.wait_for()
  return tab
 def click(t,label):t.get_by_role('button',name=label,exact=True).click()
 a=new();click(a,'My requests');a.locator('textarea').fill('Example request')
 click(a,'Send request');a.get_by_text('Example request',exact=True).wait_for()
 assert a.evaluate("async()=> api('admin').catch(e=>e.status)")==403
 click(a,'Sign out');click(a,'Sign in');a.locator('.project').first.wait_for()
 a.goto(url+'/admin/?lang=en')
 assert a.get_by_text('Create account').count()==0
 with sqlite3.connect(db) as con:
  con.execute("delete from members where credential='admin-password'")
  con.execute('update members set owner=0 where owner=1')
 assert a.evaluate("async()=>api('options',{kind:'owner'}).catch(e=>e.status)")==403
 owner=new(True)
 owner.goto(url+'/admin/?lang=en&first=1#setup=local-test')
 owner.locator('[name=password]').wait_for()
 import subprocess,time
 def otp():
  return subprocess.check_output(['node','-e',"console.log(new (require('otpauth').TOTP)({secret:'JBSWY3DPEHPK3PXP'}).generate())"],text=True).strip()
 pw=secrets.token_hex(16)
 def fill():
  owner.locator('[name=password]').fill(pw)
  owner.locator('[name=code]').fill(otp())
 fill()
 owner.locator('[name=repeat]').fill(pw)
 click(owner,'Save and sign in')
 owner.wait_for_selector('.bars')
 click(owner,'Sign out')
 fill();click(owner,'Sign in')
 owner.get_by_text('Use a fresh code.').wait_for()
 with sqlite3.connect(db) as con:con.execute('update members set counter=0 where owner=1')
 fill();click(owner,'Sign in')
 a.goto(url+'/?lang=en');click(a,'Sign in');a.locator('.project').first.wait_for()
 owner.wait_for_selector('.bars')
 owner.wait_for_timeout(620);owner.screenshot(path='../../../work/mobile-admin.png')
 for width in (320,390,768,1366):
  owner.set_viewport_size({'width':width,'height':850})
  assert owner.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
 owner.screenshot(path='../../../work/desktop-admin.png');owner.get_by_text('Inbox',exact=False).first.click()
 owner.locator('textarea').first.fill('Received');owner.get_by_role('button',name='Save',exact=True).first.click()
 owner.wait_for_timeout(450)
 a.evaluate("init()");click(a,'My requests');a.get_by_text('Received',exact=True).wait_for()
 click(owner,'Site editor');owner.locator('textarea').fill('Test intro');owner.once('dialog',lambda d:d.accept());click(owner,'Publish')
 owner.get_by_text('Saved',exact=True).wait_for()
 print('PASS')
 b.close()
