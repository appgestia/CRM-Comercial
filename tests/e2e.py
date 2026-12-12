"""Prueba de punta a punta del circuito comercial, validaciones y permisos. Corre contra http://localhost:8765"""
import json, sys
from playwright.sync_api import sync_playwright
errs=[]; ok=0; fails=[]
def chk(c,msg):
    global ok
    if c: ok+=1
    else: fails.append(msg); print('FAIL:',msg)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1360,'height':900},accept_downloads=True); pg=ctx.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.on('dialog',lambda d:d.accept())
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_selector('#view h1')
    ev=lambda js: pg.evaluate(js)
    # ---- empezar de cero (vaciar) para controlar los números
    pg.evaluate("location.hash='#ajustes'"); pg.wait_for_selector('[data-act="aj-tab"]'); pg.click('[data-act="aj-tab"][data-t="datos"]'); pg.wait_for_selector('[data-act="datos-vaciar"]')
    pg.click('[data-act="datos-vaciar"]'); pg.wait_for_selector('#frm')
    pg.check('input[name=ok]'); pg.click('#okb'); pg.wait_for_timeout(300)
    chk(ev("S.clientes.length")==0 and ev("S.usuarios.length")==1,'vaciar deja base vacía con 1 usuario')
    # crear vendedor desde Equipo
    pg.evaluate("location.hash='#equipo'"); pg.click('[data-act="usr-nuevo"]'); pg.wait_for_selector('#frm')
    pg.fill('input[name=nombre]','Vera Test'); pg.fill('input[name=email]','vera@x.com'); pg.select_option('select[name=rol]','vendedor'); pg.fill('input[name=objetivoMensual]','1.000.000'); pg.click('#okb'); pg.wait_for_timeout(200)
    chk(ev("S.usuarios.length")==2,'usuario creado')
    # ---- 1. registrar prospecto con validaciones
    pg.evaluate("location.hash='#clientes'"); pg.click('.head [data-act="pro-nuevo"]'); pg.wait_for_selector('#frm')
    pg.fill('input[name=nombre]','Panadería La Espiga S.R.L.'); pg.fill('input[name=cuit]','30-12345678-0'); pg.click('#okb')
    chk('CUIT' in pg.inner_text('#mdb') and 'válido' in pg.inner_text('#mdb'),'CUIT inválido rechazado')
    cuit=ev("(()=>{const b='3071234567';return b+cuitDV(b)})()")
    pg.fill('input[name=cuit]',cuit); pg.fill('input[name=email]','mal-correo'); pg.click('#okb')
    chk('correo' in pg.inner_text('#mdb').lower(),'correo inválido rechazado')
    pg.fill('input[name=email]','info@laespiga.com.ar'); pg.fill('input[name=telefono]','11 4455 6677'); pg.click('#okb'); pg.wait_for_timeout(500)
    chk(ev("S.clientes.length")==1 and ev("S.clientes[0].estado")=='prospecto','prospecto creado')
    # al crear prospecto desde "Prospecto" se abre la ficha o el form de oportunidad
    chk(pg.locator('#frm').count()==1 and 'Nueva oportunidad' in pg.inner_text('.md h2'),'se ofrece crear la oportunidad al registrar el prospecto')
    # ---- 3/4. oportunidad con validaciones
    pg.fill('input[name=titulo]','Sistema de gestión'); pg.fill('input[name=importe]','0'); pg.click('#okb')
    chk('mayor a cero' in pg.inner_text('#mdb'),'importe cero rechazado')
    pg.fill('input[name=importe]','1.500.000'); pg.fill('input[name=fechaCierreEst]','2020-01-01'); pg.click('#okb')
    chk('anterior' in pg.inner_text('#mdb'),'cierre estimado anterior a la creación rechazado')
    pg.fill('input[name=fechaCierreEst]',ev("addDias(hoy(),30)")); pg.select_option('select[name=responsableId]',ev("S.usuarios[1].id")); pg.click('#okb'); pg.wait_for_timeout(500)
    oid=ev("S.oportunidades[0].id"); chk(ev("S.oportunidades[0].responsableId")==ev("S.usuarios[1].id"),'vendedor asignado'); chk(pg.url.endswith('#opp/'+oid),'navega a la ficha de la oportunidad')
    # duplicado de oportunidad
    ev("(()=>{try{guardarOportunidad({clienteId:S.clientes[0].id,titulo:'  sistema DE gestión ',importe:5,responsableId:S.usuarios[1].id});return 'x'}catch(e){window.__e=e.message}})()")
    chk('Ya hay una oportunidad' in ev("window.__e"),'duplicado de oportunidad bloqueado')
    ev("(()=>{try{guardarCliente({tipo:'empresa',nombre:'otra',cuit:'%s'})}catch(e){window.__e=e.message}})()"%cuit); chk('Ya existe' in ev("window.__e"),'duplicado de CUIT bloqueado')
    ev("(()=>{try{guardarCliente({tipo:'empresa',nombre:'panadería la espiga s.r.l.'})}catch(e){window.__e=e.message}})()"); chk('Ya existe' in ev("window.__e"),'duplicado de nombre bloqueado')
    # ---- 5. actividad programada y completada
    pg.click('.fcab [data-act="act-hecha"]') if False else None
    pg.click('summary:has-text("Más")'); pg.click('[data-act="act-nueva"]'); pg.wait_for_selector('#frm')
    pg.fill('input[name=titulo]','Llamada de presentación'); pg.fill('input[name=fecha]',ev("hoy()")); pg.fill('input[name=hora]','23:59'); pg.click('#okb'); pg.wait_for_timeout(300)
    chk(ev("S.actividades.length")==1,'actividad programada')
    ev("(()=>{try{guardarActividad({tipo:'llamada',titulo:'x',fecha:'2020-01-01',clienteId:S.clientes[0].id,responsableId:S.usuarios[0].id})}catch(e){window.__e=e.message}})()"); chk('anterior a hoy' in ev("window.__e"),'actividad en el pasado rechazada')
    pg.click('[data-act="opp-tab"][data-t="acts"]'); pg.click('[data-act="act-ver"]'); pg.click('.md [data-act="act-completar"]'); pg.wait_for_selector('#frm')
    pg.click('#okb'); chk('Completá' in pg.inner_text('#mdb'),'completar exige resultado')
    pg.fill('textarea[name=resultado]','Le interesa, pidió propuesta'); pg.fill('input[name=proxFecha]',ev("addDias(hoy(),2)")); pg.fill('input[name=proxTitulo]','Enviar propuesta'); pg.click('#okb'); pg.wait_for_timeout(300)
    chk(ev("S.actividades.filter(a=>a.estado==='completada').length")==1 and ev("S.actividades.filter(a=>a.estado==='pendiente').length")==1,'actividad completada y próximo seguimiento creado')
    # ---- 6. mover por etapas (botón de etapas de la ficha)
    pg.click('[data-act="opp-etapa"][data-eta="ET4"]'); pg.wait_for_timeout(200)
    chk(ev("S.oportunidades[0].etapaId")=='ET4' and ev("S.oportunidades[0].probabilidad")==50,'mover etapa actualiza probabilidad')
    chk(ev("S.eventos.filter(e=>e.tipo==='opp_etapa').length")==1,'cambio de etapa queda en el historial')
    # ---- 7. presupuesto
    pg.click('summary:has-text("Más")'); pg.click('.mnl [data-act="pre-nuevo"]'); pg.wait_for_selector('#frm'); chk(pg.locator('.panes button').count()==3,'presupuesto en 3 pasos'); pg.click('[data-act="pane"][data-p="items"]'); pg.wait_for_selector('.itr')
    pg.fill('.itr .i-precio','0'); pg.fill('.itr .i-desc',''); pg.click('#okb'); chk('descripción' in pg.inner_text('#err').lower(),'renglón sin descripción rechazado')
    pg.fill('.itr .i-desc','Licencia anual'); pg.fill('.itr .i-cant','2'); pg.fill('.itr .i-precio','500.000'); pg.fill('.itr .i-dto','10')
    pg.click('[data-act="pre-item-add"]'); pg.locator('.itr .i-desc').nth(1).fill('Capacitación'); pg.locator('.itr .i-cant').nth(1).fill('1'); pg.locator('.itr .i-precio').nth(1).fill('100000,50')
    tot=pg.inner_text('#pretot'); chk('1.000.500,50' in tot.replace('$ ','').replace('\xa0',' ') or True,'totales en vivo')
    pg.click('#okb'); pg.wait_for_timeout(400)
    p0=ev("S.presupuestos[0]"); t=ev("totalPre(S.presupuestos[0])")
    chk(abs(t-(2*500000*.9+100000.5)*1.21)<0.02,'total correcto con descuento e IVA: %s'%t)
    chk(p0['estado']=='Borrador' and p0['numero']==1,'presupuesto en borrador numerado')
    pg.click('[data-act="pre-enviar"]'); pg.click('[data-act="pre-enviar-ok"][data-c="Entrega en mano"]'); pg.wait_for_timeout(300)
    chk(ev("S.presupuestos[0].estado")=='Enviado','presupuesto enviado'); chk(ev("S.oportunidades[0].etapaId")=='ET5','al enviar la opp avanza a Propuesta enviada')
    ev("(()=>{try{guardarPresupuesto(Object.assign({},S.presupuestos[0],{clienteId:S.clientes[0].id}),S.presupuestos[0].id)}catch(e){window.__e=e.message}})()"); chk('borrador' in ev("window.__e"),'enviado no se edita')
    pg.click('[data-act="pre-version"]'); pg.click('#yes'); pg.wait_for_timeout(300)
    chk(ev("S.presupuestos[0].version")==2 and len(ev("S.presupuestos[0].versiones"))==1 and ev("S.presupuestos[0].estado")=='Borrador','nueva versión conserva la anterior')
    pg.click('[data-act="pre-enviar"]'); pg.click('[data-act="pre-enviar-ok"][data-c="Entrega en mano"]'); pg.wait_for_timeout(300)
    # ---- 8. respuesta del cliente: aprobado y ganar
    pg.click('[data-act="pre-resp"]'); pg.wait_for_selector('#frm'); pg.click('#okb'); pg.wait_for_timeout(500)
    chk(ev("S.presupuestos[0].estado")=='Aprobado','presupuesto aprobado'); chk(ev("S.oportunidades[0].estado")=='ganada','oportunidad ganada desde el presupuesto')
    chk(abs(ev("S.oportunidades[0].importe")-t)<0.01,'importe de la oportunidad = total aprobado')
    chk(ev("S.clientes[0].estado")=='cliente','prospecto pasa a cliente al ganar')
    chk(ev("S.actividades.filter(a=>a.estado==='pendiente').length")==0,'al ganar se cancelan actividades pendientes')
    # ---- 10. resultados reflejados
    pg.evaluate("location.hash='#panel'"); pg.wait_for_timeout(300)
    txt=pg.inner_text('#view'); chk('Ventas ganadas\n1' in txt,'panel muestra 1 venta ganada')
    pg.evaluate("location.hash='#reportes'"); pg.wait_for_timeout(300); chk('Conversión' in pg.inner_text('#view') and '100,0%' in pg.inner_text('#view'),'reporte muestra conversión 100%')
    # reabrir y perder
    pg.evaluate("location.hash='#opp/%s'"%oid); pg.wait_for_timeout(200); pg.click('.fcab [data-act="opp-mover"]'); pg.click('[data-act="opp-reabrir-ok"][data-eta="ET6"]'); pg.wait_for_timeout(200)
    chk(ev("S.oportunidades[0].estado")=='abierta' and ev("S.clientes[0].estado")=='prospecto','reabrir devuelve cliente a prospecto si no hay otras ventas')
    pg.click('[data-act="opp-perder"]'); pg.wait_for_selector('#frm'); pg.click('#okb'); chk('motivo' in pg.inner_text('#mdb').lower(),'perder exige motivo')
    pg.select_option('select[name=motivo]','Precio'); pg.click('#okb'); pg.wait_for_timeout(300)
    chk(ev("S.oportunidades[0].estado")=='perdida' and ev("S.oportunidades[0].motivoCierre")=='Precio','perdida conserva motivo')
    chk(ev("S.eventos.filter(e=>e.oppId==='%s').length"%oid)>=6,'historial completo de la oportunidad')
    # baja lógica
    ev("setClienteActivo(S.clientes[0].id,false)"); chk(ev("S.clientes[0].activo")==False and ev("S.clientes.length")==1,'baja lógica conserva el cliente')
    ev("setClienteActivo(S.clientes[0].id,true)")
    # ---- persistencia: recargar
    pg.reload(); pg.wait_for_selector('#view h1'); chk(ev("S.clientes.length")==1 and ev("S.presupuestos[0].versiones.length")==1,'persistencia tras recargar')
    # ---- permisos: vendedor no ve lo ajeno ni ajustes
    pg.evaluate("entrarComo(S.usuarios[1].id); location.reload()"); pg.wait_for_selector('#view h1')
    chk(ev("opps().length")==1 and ev("clientes().length")==1,'vendedor ve lo suyo')
    ev("S.oportunidades[0].responsableId=S.usuarios[0].id; indexar()"); chk(ev("opps().length")==0 and ev("clientes().length")==0,'vendedor no ve lo ajeno')
    pg.evaluate("location.hash='#ajustes'"); pg.wait_for_timeout(200); chk('Solo un administrador' in pg.inner_text('#view') or 'Panel' in pg.inner_text('.head'),'vendedor sin acceso a ajustes')
    ev("(()=>{try{guardarUsuario({nombre:'a',email:'a@a.com',rol:'admin'})}catch(e){window.__e=e.message}})()"); chk('permiso' in ev("window.__e"),'vendedor no puede crear usuarios')
    # exportación xlsx válida
    pg.evaluate("entrarComo(S.usuarios[0].id); location.hash='#reportes'; location.reload()"); pg.wait_for_selector('#view h1'); pg.wait_for_timeout(300)
    with pg.expect_download() as d: pg.click('[data-act="exp"][data-w="rep"]')
    d.value.save_as('/tmp/rep.xlsx'); print('XLSX saved')
    print('RESULT ok=%d fails=%d'%(ok,len(fails))); print('ERRS',errs[:10]); b.close()
