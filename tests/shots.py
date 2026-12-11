from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,vp in [('d',{'width':1360,'height':900}),('m',{'width':390,'height':800})]:
        pg=b.new_page(viewport=vp); pg.goto('http://localhost:8765/index.html'); pg.wait_for_selector('.head')
        for v in ['panel','clientes','pipeline','actividades','reportes']+(['presupuestos'] if name=='d' else []):
            pg.evaluate(f"location.hash='#{v}'"); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/{name}_{v}.png')
    b.close()
