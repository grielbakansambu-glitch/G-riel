from playwright.sync_api import sync_playwright, expect
B='http://localhost:8798'; O={'Origin':B}
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    a=br.new_context().request
    r=a.post(B+'/api/assistant',headers=O,data={'message':'Bonjour'}); print('assistant sans clé',r.status,r.json()['error']); print('anonyme admin IA',a.get(B+'/api/admin/ai').status)
    def login(m):
        pg=br.new_context(viewport={'width':375,'height':900},service_workers='block').new_page(); pg.set_default_timeout(15000); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/admin/'); pg.fill('[name=email]',m); pg.fill('[name=password]','x'); pg.click('#login button'); pg.fill('[name=code]','123456'); pg.click('#mfa button'); expect(pg.locator('#me')).to_be_visible()
        pg.goto(B+'/admin/ia/'); expect(pg.locator('#providers table')).to_be_visible(); return pg
    o=login('o@x.test'); print(o.inner_text('#providers').replace('\n',' | ')); print(o.inner_text('#events')[:100])
    o.fill('[name=model0]','gemini-test'); o.click('#config button'); expect(o.locator('#status')).to_have_text('Configuration enregistrée.'); o.reload(); expect(o.locator('[name=model0]')).to_have_value('gemini-test'); print('modèle persisté')
    o.click('#test'); expect(o.locator('#status')).to_contain_text('Clé absente'); print(o.inner_text('#status'))
    print('débordement',o.evaluate('document.documentElement.scrollWidth>innerWidth'))
    v=login('v@x.test'); print('lecteur: bouton',v.locator('#config button').count(),'PUT/test',[v.evaluate(f"fetch('/api/admin/ai{s}',{{method:'{m}',body:'{{}}'}}).then(r=>r.status)") for s,m in [('','PUT'),('/test','POST')]]); print('erreurs JS',errs)
