import sys
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1360,'height':900})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_selector('.head')
    for v in ['panel','clientes','pipeline','oportunidades','actividades','presupuestos','equipo','reportes','ajustes']:
        pg.evaluate(f"location.hash='#{v}'"); pg.wait_for_timeout(250)
        t=pg.inner_text('#view')[:60].replace('\n',' | ')
        print(v,'->',t, '| len',len(pg.inner_text('#view')))
    print('ERRS',errs[:12])
    pg.screenshot(path='/tmp/panel.png'); b.close()
