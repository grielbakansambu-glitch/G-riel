from playwright.sync_api import sync_playwright, expect
B='http://localhost:8799'; V='00000000-0000-0000-0000-000000000002'
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    def login(m):
        pg=br.new_context(viewport={'width':375,'height':900},service_workers='block').new_page(); pg.set_default_timeout(15000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto(B+'/admin/'); pg.fill('[name=email]',m); pg.fill('[name=password]','x'); pg.click('#login button'); pg.fill('[name=code]','123456'); pg.click('#mfa button'); expect(pg.locator('#me')).to_be_visible(); return pg
    st=lambda pg,u,m='GET',b=None: pg.evaluate("([u,m,b])=>fetch(u,{method:m,body:b}).then(r=>r.status)",[u,m,b])
    o=login('o@x.test'); v=login('v@x.test')
    print('lecteur',[st(v,'/api/admin/'+s) for s in ['settings','users','audit','services']])
    for s in ['services','parametres','acces','journal']:
        o.goto(f'{B}/admin/{s}/'); expect(o.locator('#view > *').first).to_be_visible(); print(s,'débordement',o.evaluate('document.documentElement.scrollWidth>innerWidth'))
    o.goto(B+'/admin/parametres/'); o.uncheck('[name=feedback_enabled]'); o.click('#view button'); expect(o.locator('#status')).to_have_text('Enregistré.')
    print('retour fermé',o.evaluate("fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({source:'general',category:'other',locale:'fr',message:'test'})}).then(r=>r.status)"))
    print('soi-même',st(o,'/api/admin/users','PATCH','{"user_id":"00000000-0000-0000-0000-000000000001","active":false}'))
    o.goto(B+'/admin/acces/'); o.get_by_role('button',name='Révoquer les sessions').nth(1).click(); expect(o.locator('#status')).to_have_text('Enregistré.')
    print('après révocation',st(v,'/api/admin/me'))
    o.goto(B+'/admin/journal/'); expect(o.locator('#view table')).to_be_visible(); print('journal',o.locator('#view tr').count()>1,'erreurs JS',errs)
