import json,urllib.request
from playwright.sync_api import sync_playwright, expect
B='http://localhost:8797'
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    a=br.new_context().request
    for u in ['/admin/inventory.json','/admin/%69nventory.json','/api/admin/overview']:
        r=a.get(B+u,max_redirects=0); print('anonyme',u,r.status,'pages' in r.text())
    pg=br.new_context(viewport={'width':1280,'height':1000},service_workers='block').new_page(); pg.set_default_timeout(15000); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'/admin/'); pg.fill('[name=email]','v@x.test'); pg.fill('[name=password]','x'); pg.click('#login button'); pg.fill('[name=code]','123456'); pg.click('#mfa button')
    expect(pg.locator('#feedback')).to_contain_text('retour(s)'); expect(pg.locator('#site table').first).to_be_visible()
    print('SITE',pg.inner_text('#site')[:230].replace('\n',' | ')); print('RETOURS',pg.inner_text('#feedback')[:120].replace('\n',' | ')); print('SERVICES',pg.inner_text('#services').replace('\n',' | '))
    pg.screenshot(path='/tmp/s.png')
    pg.goto(B+'/admin/inventaire/?lang=en'); expect(pg.locator('#list li').first).to_be_visible(); t=lambda:pg.inner_text('#status')
    print('en',t()); pg.fill('[name=q]','lab-2'); print('recherche',t()); pg.fill('[name=q]',''); pg.select_option('[name=type]','lab'); print('type lab',t())
    pg.select_option('[name=state]','broken'); print('cassés',t()); pg.select_option('[name=state]',''); pg.locator('#list button').first.click(); print('détail','Liens entrants' in pg.inner_text('#detail'))
    pg.set_viewport_size({'width':375,'height':800}); print('débordement inventaire',pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
    pg.goto(B+'/admin/'); expect(pg.locator('#feedback')).to_contain_text('retour'); print('débordement tableau',pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
    pg.goto(B+'/admin/retours/'); expect(pg.locator('#list li').first).to_be_visible(); print('lot4 ok',pg.inner_text('#status')); print('erreurs JS',errs)
