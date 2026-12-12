"""Comprueba que ninguna pantalla necesita barra de desplazamiento y que no hay contenido recortado."""
import sys
from playwright.sync_api import sync_playwright
sizes=[(1366,768),(1920,1080),(1280,720),(1024,768)]
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for (w,h) in sizes:
        pg=b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://localhost:8765/index.html'); pg.wait_for_selector('#view h1')
        views=['panel','clientes','pipeline','oportunidades','actividades','presupuestos','equipo','reportes','ajustes']
        for v in views:
            pg.evaluate("location.hash='#%s'"%v); pg.wait_for_timeout(350)
            r=pg.evaluate("""()=>{const m=document.querySelector('#view');const clip=[];document.querySelectorAll('.fitbox').forEach(c=>{const i=c.firstElementChild; if(i&&i.offsetHeight>c.clientHeight+2) clip.push((c.dataset.fit)+':'+i.offsetHeight+'>'+c.clientHeight)});
              return {doc:document.documentElement.scrollHeight-innerHeight, main:m.scrollHeight-m.clientHeight, clip}}""")
            if r['doc']>0 or r['main']>1 or r['clip']: bad.append((w,h,v,r))
        # fichas, tabs
        tabs=[('cliente',"S.clientes.find(c=>c.activo!==false&&c.tipo==='empresa').id",['resumen','contactos','opps','acts','pres','hist'],'cli-tab'),('opp',"S.oportunidades.find(o=>o.estado==='abierta').id",['resumen','acts','pres','notas','arch','hist'],'opp-tab')]
        for (vw,idjs,ts,act) in tabs:
            pg.evaluate("location.hash='#%s/'+%s"%(vw,idjs)); pg.wait_for_timeout(300)
            for t in ts:
                pg.click('[data-act="%s"][data-t="%s"]'%(act,t)); pg.wait_for_timeout(250)
                r=pg.evaluate("""()=>{const m=document.querySelector('#view');const clip=[];document.querySelectorAll('.fitbox').forEach(c=>{const i=c.firstElementChild; if(i&&i.offsetHeight>c.clientHeight+2) clip.push(c.dataset.fit)});return {main:m.scrollHeight-m.clientHeight,clip}}""")
                if r['main']>1 or r['clip']: bad.append((w,h,vw+':'+t,r))
        for vw,key,ts,act in [('reportes','',['ventas','embudo','perdidas','vendedores','clientes'],'rep-tab'),('equipo','',['usuarios','equipos'],'eq-tab'),('ajustes','',['empresa','etapas','listas','datos'],'aj-tab')]:
            pg.evaluate("location.hash='#%s'"%vw); pg.wait_for_timeout(300)
            for t in ts:
                pg.click('[data-act="%s"][data-t="%s"]'%(act,t)); pg.wait_for_timeout(250)
                r=pg.evaluate("""()=>{const m=document.querySelector('#view');const clip=[];document.querySelectorAll('.fitbox').forEach(c=>{const i=c.firstElementChild; if(i&&i.offsetHeight>c.clientHeight+2) clip.push(c.dataset.fit)});return {main:m.scrollHeight-m.clientHeight,clip}}""")
                if r['main']>1 or r['clip']: bad.append((w,h,vw+':'+t,r))
        for m_ in ['mes','semana','dia']:
            pg.evaluate("location.hash='#actividades'"); pg.wait_for_selector('[data-act="ag-modo"]'); pg.click('[data-act="ag-modo"][data-m="%s"]'%m_); pg.wait_for_timeout(250)
            r=pg.evaluate("""()=>{const m=document.querySelector('#view');return {main:m.scrollHeight-m.clientHeight}}""")
            if r['main']>1: bad.append((w,h,'agenda:'+m_,r))
        print(w,h,'errores JS:',errs[:3])
    b.close()
print('PROBLEMAS:',len(bad))
for x in bad[:25]: print(x)
