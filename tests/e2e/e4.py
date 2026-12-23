from playwright.sync_api import sync_playwright, expect
B='http://localhost:8796'
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    def login(mail,w=1280):
        pg=br.new_context(viewport={'width':w,'height':900},service_workers='block').new_page(); pg.set_default_timeout(15000); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/admin/retours/'); pg.fill('[name=email]',mail); pg.fill('[name=password]','x'); pg.click('#login button')
        pg.fill('[name=code]','123456'); pg.click('#mfa button'); pg.wait_for_url('**/admin/'); pg.goto(B+'/admin/retours/'); pg.wait_for_selector('#list li'); return pg
    t=lambda pg:pg.inner_text('#status')
    def apply(pg,**f):
        pg.eval_on_selector('#filters','f=>f.reset()')
        for k,v in f.items():
            pg.select_option(f'[name={k}]',v) if k in('source','locale') else pg.fill(f'#filters [name={k}]',v)
        with pg.expect_response('**/api/admin/feedback?*'): pg.click('#filters button')
        pg.wait_for_timeout(300)
    pg=login('o@x.test'); print('total',t(pg),pg.inner_text('#pageinfo'))
    pg.click('#next'); expect(pg.locator('#list li')).to_have_count(4); print('page 2 ok')
    for f in [dict(source='lab'),dict(q='aiguille'),dict(q='a,b)("%'),dict(locale='en'),dict(to='2000-01-01')]:
        apply(pg,**f); print(f,t(pg))
    apply(pg,q='aiguille'); pg.click('#list button'); pg.wait_for_selector('#detail h3'); print('XSS neutralisé',pg.locator('#detail img').count()==0)
    pg.locator('#detail select').select_option('in_progress'); pg.get_by_text('Statut enregistré.').wait_for()
    pg.locator('#detail textarea').nth(0).fill('Merci'); pg.get_by_text('Enregistrer le brouillon').click(); pg.get_by_text('Brouillon enregistré.').wait_for()
    pg.locator('#detail textarea').nth(1).fill('Note test'); pg.get_by_text('Ajouter la note').click(); pg.get_by_text('Note ajoutée.').wait_for()
    pg.reload(); pg.wait_for_selector('#detail h3'); d=pg.inner_text('#detail'); print('persisté','Note test' in d,'Nouveau → En cours' in d,'brouillon modifié' in d, pg.locator('#detail textarea').nth(0).input_value())
    fid=pg.url.split('id=')[1]; pg.screenshot(path='/tmp/d.png')
    v=login('v@x.test',375); v.goto(B+'/admin/retours/?id='+fid); v.wait_for_selector('#detail h3')
    print('lecteur: ajout',v.get_by_text('Ajouter la note').count(),'historique','En cours' in v.inner_text('#detail'),'débordement',v.evaluate('document.documentElement.scrollWidth>innerWidth'))
    print('lecteur PATCH/POST',[v.evaluate(f"fetch('/api/admin/feedback/{fid}{s}',{{method:'{m}',body:'{{}}'}}).then(r=>r.status)") for s,m in [('','PATCH'),('/notes','POST')]])
    pg.route('**/api/admin/feedback?*',lambda r:r.abort()); pg.click('#filters button'); pg.wait_for_timeout(500); print('coupure:',t(pg)); print('erreurs JS',errs)
