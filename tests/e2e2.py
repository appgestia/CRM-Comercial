import json
from playwright.sync_api import sync_playwright
errs=[]; ok=0
def chk(c,m):
    global ok
    if c: ok+=1
    else: print('FAIL:',m)
def dnd(src,dst):
    dt=src.page.evaluate_handle("new DataTransfer()")
    src.dispatch_event('dragstart',{'dataTransfer':dt}); dst.dispatch_event('dragover',{'dataTransfer':dt}); dst.dispatch_event('drop',{'dataTransfer':dt}); src.dispatch_event('dragend',{'dataTransfer':dt})
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1360,'height':900},accept_downloads=True); pg=ctx.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_selector('#view h1'); ev=pg.evaluate
    # búsqueda, filtros, orden y paginación en clientes
    pg.evaluate("location.hash='#clientes'"); pg.wait_for_selector('#lst table')
    n0=pg.locator('#lst tbody tr').count(); chk(5<=n0<=14,'filas por página adaptadas al alto (%d)'%n0); chk('1–%d de'%n0 in pg.inner_text('#lst'),'contador de paginación'); chk(pg.evaluate('document.documentElement.scrollHeight<=innerHeight'),'sin scroll vertical en la lista')
    pg.click('[data-act="pag"][data-p="2"]'); chk('%d–'%(n0+1) in pg.inner_text('#lst'),'página 2')
    pg.fill('.srch input','molinos'); pg.wait_for_timeout(200); chk(pg.locator('#lst tbody tr').count()==1,'búsqueda por nombre')
    pg.fill('.srch input',''); pg.click('th[data-k="n"]'); first=pg.locator('#lst tbody tr:first-child b').first.inner_text(); pg.click('th[data-k="n"]'); chk(first!=pg.locator('#lst tbody tr:first-child b').first.inner_text(),'orden asc/desc')
    pg.select_option('[data-bind="f.cli.est"]','prospectos'); chk(all('Prospecto' in t for t in pg.locator('#lst tbody tr td:nth-child(2)').all_inner_texts()),'filtro prospectos')
    pg.select_option('[data-bind="f.cli.est"]','baja'); chk(pg.locator('#lst tbody tr').count()==1,'filtro dados de baja muestra el cliente inactivo')
    pg.select_option('[data-bind="f.cli.est"]','activos')
    # CSV de clientes
    with pg.expect_download() as d: pg.click('details.mnu summary'); pg.click('[data-act="exp"][data-f="csv"]')
    d.value.save_as('/tmp/clientes.csv'); raw=open('/tmp/clientes.csv','rb').read(); chk(raw.startswith(b'\xef\xbb\xbf') and b';' in raw and len(raw.splitlines())>10,'CSV con BOM y ;')
    # ficha de cliente + contacto
    cid=ev("S.clientes.find(c=>c.tipo==='empresa'&&c.activo!==false).id"); pg.evaluate("location.hash='#cliente/%s'"%cid); pg.wait_for_selector('.fcab')
    pg.click('[data-act="cli-tab"][data-t="contactos"]'); pg.click('[data-act="con-nuevo"]'); pg.fill('input[name=nombre]','Nuevo Contacto'); pg.click('#okb'); chk('al menos un correo' in pg.inner_text('#mdb'),'contacto sin correo/teléfono rechazado')
    pg.fill('input[name=email]','nc@empresa.com'); pg.click('#okb'); pg.wait_for_timeout(200); chk('Nuevo Contacto' in pg.inner_text('.tabbody'),'contacto agregado')
    for t in ['opps','acts','pres','hist','resumen']:
        pg.click('[data-act="cli-tab"][data-t="%s"]'%t); pg.wait_for_timeout(80)
    # pipeline: drag & drop real
    pg.evaluate("location.hash='#pipeline'"); pg.wait_for_selector('.kc[draggable=true]')
    card=pg.locator('.kcol[data-eta="ET1"] .kc').first; oid=card.get_attribute('data-id'); dnd(card,pg.locator('.kcol[data-eta="ET3"]')); pg.wait_for_timeout(300)
    chk(ev("IDX.opp['%s'].etapaId"%oid)=='ET3','drag & drop mueve la oportunidad')
    # soltar en Ganado abre modal de cierre
    card=pg.locator('.kcol[data-eta="ET2"] .kc').first; oid2=card.get_attribute('data-id'); dnd(card,pg.locator('.kcol[data-eta="ET7"]')); pg.wait_for_selector('#frm')
    chk('ganada' in pg.inner_text('.md h2').lower(),'modal de cierre ganado'); pg.fill('input[name=importe]','1.234.567'); pg.click('#okb'); pg.wait_for_timeout(300)
    chk(ev("IDX.opp['%s'].estado"%oid2)=='ganada' and ev("IDX.opp['%s'].importe"%oid2)==1234567,'cierre ganado con importe final')
    # botón mover (alternativa táctil)
    card=pg.locator('.kcol[data-eta="ET4"] .kc').first; oid3=card.get_attribute('data-id'); card.locator('.kmv').click(); pg.click('[data-act="opp-mover-ok"][data-eta="ET5"]'); pg.wait_for_timeout(250)
    chk(ev("IDX.opp['%s'].etapaId"%oid3)=='ET5','botón mover')
    # agenda en los tres modos + lista
    pg.evaluate("location.hash='#actividades'"); pg.wait_for_selector('#ag'); pg.click('[data-act="ag-modo"][data-m="lista"]'); pg.wait_for_selector('#lst table'); chk(pg.locator('#lst tbody tr').count()>0,'lista de actividades')
    for m in ['mes','semana','dia']:
        pg.click('[data-act="ag-modo"][data-m="%s"]'%m); pg.wait_for_selector('#ag'); pg.click('[data-act="ag-ir"][data-d="1"]'); pg.click('[data-act="ag-hoy"]')
    pg.click('[data-act="ag-modo"][data-m="mes"]'); chk(pg.locator('.ach').count()>0,'agenda mensual con actividades')
    pg.locator('.ach').first.click(); chk(pg.locator('.md').count()==1,'detalle de actividad'); pg.click('.md [data-act="cerrar"], .md [data-act="act-cancelar"]'); pg.keyboard.press('Escape')
    # equipo: desactivar con reasignación
    pg.evaluate("location.hash='#equipo'"); pg.wait_for_selector('table')
    uid=ev("S.usuarios.find(u=>u.rol==='vendedor'&&S.oportunidades.some(o=>o.responsableId===u.id&&o.estado==='abierta')).id"); nab=ev("S.oportunidades.filter(o=>o.responsableId==='%s'&&o.estado==='abierta').length"%uid)
    try: ev("setUsuarioActivo('%s',false)"%uid); chk(False,'desactivar sin reasignar debe fallar')
    except Exception as e: chk('reasignar' in str(e).lower(),'desactivar con datos exige reasignar')
    dest=ev("S.usuarios.find(u=>u.rol==='vendedor'&&u.id!=='%s').id"%uid); ev("setUsuarioActivo('%s',false,'%s')"%(uid,dest)); chk(ev("S.oportunidades.filter(o=>o.responsableId==='%s'&&o.estado==='abierta').length"%uid)==0,'reasignación de oportunidades')
    # ajustes: etapas
    ev("entrarComo(S.usuarios[0].id)"); pg.evaluate("location.hash='#ajustes'"); pg.wait_for_selector('[data-act="aj-tab"]')
    ev("guardarEtapa({nombre:'Calificado',prob:40,color:'#112233'})"); idx=ev("S.config.etapas.map(e=>e.nombre)"); chk(idx[-3]=='Calificado' and idx[-1]=='Perdido','nueva etapa antes de los cierres')
    try: ev("borrarEtapa('ET1')"); chk(False,'no debe borrar etapa con oportunidades')
    except Exception as e: chk('Movelas' in str(e) or 'oportunidades' in str(e),'etapa con oportunidades no se borra')
    # respaldo ida y vuelta
    snap=ev("JSON.stringify(respaldo())"); n=ev("S.clientes.length"); ev("S.clientes.pop(); indexar()"); ev("restaurar(JSON.parse(%s))"%json.dumps(snap)); chk(ev("S.clientes.length")==n,'restaurar respaldo')
    try: ev("restaurar({v:1,config:{etapas:[]},clientes:[]})"); chk(False,'respaldo inválido')
    except Exception as e: chk(True,'respaldo inválido rechazado')
    # impresión de presupuesto + versiones
    pid=ev("S.presupuestos[0].id"); pg.evaluate("location.hash='#presupuesto/%s'"%pid); pg.wait_for_selector('.doc'); chk('IVA' in pg.inner_text('.doc'),'documento de presupuesto')
    chk('IVA' in ev("htmlImpresion(S.presupuestos[0])"),'HTML imprimible')
    # archivos adjuntos
    oid=ev("S.oportunidades.find(o=>o.estado==='abierta').id"); pg.evaluate("location.hash='#opp/%s'"%oid); pg.click('[data-act="opp-tab"][data-t="arch"]')
    open('/tmp/a.txt','w').write('hola'); pg.set_input_files('input[type=file]','/tmp/a.txt'); pg.wait_for_timeout(400); chk(ev("S.archivos.length")==1 and 'a.txt' in pg.inner_text('.tabbody'),'adjuntar archivo')
    with pg.expect_download() as d: pg.click('[data-act="arch-bajar"]')
    chk(open(d.value.path()).read()=='hola','descargar adjunto')
    # recordatorio
    ev("(()=>{const a=S.actividades.find(x=>x.estado==='pendiente'); a.responsableId=yo().id; a.fecha=hoy(); a.hora=pad(new Date().getHours())+':'+pad(new Date().getMinutes()); a.recordatorio=60; localStorage.removeItem('trato_crm_rec'); revisarRecordatorios();})()"); chk(pg.locator('#recs .rec').count()>=1,'recordatorio visible')
    # tema oscuro
    pg.click('[data-act="tema"]'); chk(ev("document.documentElement.dataset.theme")=='dark','tema oscuro')
    pg.screenshot(path='/tmp/dark.png')
    # móvil
    m=b.new_context(viewport={'width':390,'height':800}).new_page(); m.goto('http://localhost:8765/index.html'); m.wait_for_selector('#view h1')
    chk(m.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),'sin scroll horizontal en panel móvil')
    for v in ['clientes','pipeline','oportunidades','actividades','presupuestos','reportes','equipo','ajustes']:
        m.evaluate("location.hash='#%s'"%v); m.wait_for_timeout(200); w=m.evaluate("document.documentElement.scrollWidth-window.innerWidth")
        if v!='pipeline': chk(w<=1,'sin scroll horizontal en %s (+%d)'%(v,w))
    m.click('#bnav [data-act="menu"]'); chk(m.evaluate("$('#side').classList.contains('abierta')"),'menú móvil')
    print('RESULT ok=%d'%ok); print('ERRS',errs[:8]); b.close()
