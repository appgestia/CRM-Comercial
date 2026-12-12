/* Trato CRM · Arranque, navegación, barra lateral, recordatorios y sincronización entre pestañas. */
'use strict';
const NAV=()=>[['#','Comercial'],['panel','Panel','panel'],['clientes','Clientes','clientes'],['pipeline','Embudo','pipeline'],['oportunidades','Oportunidades','oportunidades'],['#','Seguimiento'],['actividades','Actividades','actividades'],['presupuestos','Presupuestos','presupuestos'],['#','Gestión'],['equipo',verTodo()?'Equipo':'Mi desempeño','equipo'],['reportes','Reportes','reportes'],...(puede('config')?[['ajustes','Ajustes','ajustes']]:[])];
const PADRE={cliente:'clientes',opp:'oportunidades',presupuesto:'presupuestos'};
const TITULOS={panel:'Panel',clientes:'Clientes',cliente:'Cliente',pipeline:'Embudo',oportunidades:'Oportunidades',opp:'Oportunidad',actividades:'Actividades',presupuestos:'Presupuestos',presupuesto:'Presupuesto',equipo:'Equipo',reportes:'Reportes',ajustes:'Ajustes'};
function parseHash(){ const [v,a]=(location.hash.slice(1)||'panel').split('/'); UI.vista=VIEWS[v]?v:'panel'; UI.arg=a||null; const k=UI.vista+'|'+UI.arg; if(UI._k!==k){ UI._k=k; if(UI.vista==='cliente') UI.tab.cli='resumen'; if(UI.vista==='opp') UI.tab.opp='resumen'; } }
function irA(v,arg){ const h='#'+v+(arg?'/'+arg:''); if(location.hash===h){ render(true); scrollTo(0,0); } else location.hash=h; }
function navHtml(){ const c=contadores(), act=PADRE[UI.vista]||UI.vista; return NAV().map(([k,t,ic])=>k==='#'?`<div class="grp">${t}</div>`:`<a href="#${k}" title="${esc(t)}" class="${act===k?'on':''}" ${act===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[ic]}</svg><span class="nt">${t}</span>${c[k]?`<span class="cnt" aria-label="${c[k]} pendientes">${c[k]}</span>`:''}</a>`).join(''); }
function barraLateral(){ const u=yo(), c=S.config, tema=document.documentElement.dataset.theme||'auto';
  return `<div class="biz"><span class="ini">${esc(iniciales(c.empresa))}</span><div class="bt"><b>${esc(c.empresa)}</b><small>${esc(c.sub||'Trato CRM')}</small></div><button class="rl" data-act="rail" aria-label="${railOn()?'Expandir menú':'Contraer menú'}" title="${railOn()?'Expandir menú':'Contraer menú'}">${ico('flecha',railOn()?'':'rev')}</button></div><nav class="nav" id="nav" aria-label="Principal">${navHtml()}</nav>
  ${c.demo&&puede('config')?`<div class="demoside"><b>Datos de demostración</b><span>Todo es ficticio.</span><button class="btn sm" data-act="datos-vaciar">Empezar con mis datos</button></div>`:''}
  <div class="sidefoot"><button class="usr" data-act="usr-cambiar" aria-label="Cambiar de usuario">${avatar(u.id,1)}<span class="ut"><b>${esc(u.nombre)}</b><small>${esc(ROLES[u.rol])}</small></span></button><button class="tm" data-act="tema" aria-label="Cambiar tema (actual: ${tema==='light'?'claro':tema==='dark'?'oscuro':'automático'})" title="Tema: ${tema==='light'?'claro':tema==='dark'?'oscuro':'automático'}">${ico('sol')}</button></div>`; }
function pintarMarco(){ const side=$('#side'); if(side&&yo()) side.innerHTML=barraLateral(); const bn=$('#bnav'); if(bn) bn.innerHTML=[['panel','Panel'],['clientes','Clientes'],['pipeline','Embudo'],['actividades','Agenda']].map(([k,t])=>`<a href="#${k}" class="${(PADRE[UI.vista]||UI.vista)===k?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k==='actividades'?'actividades':k]}</svg><span>${t}</span></a>`).join('')+`<button data-act="menu" aria-label="Abrir menú"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON.menu}</svg><span>Menú</span></button>`; }
const railOn=()=>UI.rail==='on'||(UI.rail==='auto'&&UI.vista==='pipeline');
ACT.rail=()=>{ UI.rail=railOn()?'off':'on'; try{ localStorage.setItem('trato_crm_rail',UI.rail); }catch(e){} refrescar(); };
function render(nav){ if(!S||!yo()) return; parseHash(); if(UI.vista==='ajustes'&&!puede('config')) UI.vista='panel'; document.body.classList.toggle('rail',railOn()); const v=$('#view'); v.dataset.v=UI.vista;
  reflow(()=>{ v.innerHTML=VIEWS[UI.vista](UI.arg); if(AFTER[UI.vista]) AFTER[UI.vista](UI.arg); }); pintarMarco(); document.title=(TITULOS[UI.vista]||'')+' · '+S.config.empresa+' · Trato CRM'; cerrarMenu();
  if(nav){ v.classList.remove('vin'); void v.offsetWidth; v.classList.add('vin'); } }
function refrescar(){ if(!S) return; indexar(); const y=scrollY; render(); scrollTo(0,y); }
function cerrarMenu(){ const s=$('#side'); if(s) s.classList.remove('abierta'); document.body.classList.remove('menu-on'); }
ACT.menu=()=>{ const s=$('#side'); const a=s.classList.toggle('abierta'); document.body.classList.toggle('menu-on',a); };
ACT.saltar=()=>{ const v=$('#view'); v.tabIndex=-1; v.focus(); };
ACT['usr-cambiar']=()=>abrir('Cambiar de usuario',`<p class="mt0 muted sm">Este selector sirve para demostrar los permisos de cada rol. En una instalación real se reemplaza por inicio de sesión con contraseña.</p><div class="chips col">${S.usuarios.filter(u=>u.activo).map(u=>`<button class="chip ${u.id===yo().id?'on':''}" data-act="usr-entrar" data-id="${u.id}">${avatar(u.id,1)} <b>${esc(u.nombre)}</b> <small>${esc(ROLES[u.rol])}</small></button>`).join('')}</div>`,{foot:'<button class="btn" data-act="cerrar">Cerrar</button>'});
ACT['usr-entrar']=el=>{ entrarComo(el.dataset.id); cerrar(true); UI.f.cli.resp=UI.f.opp.resp=UI.f.pre.resp=UI.f.act.resp=UI.f.kan.resp=UI.panel.resp=UI.rep.resp=UI.agenda.resp=''; indexar(); location.hash='#panel'; render(true); toast('Entraste como '+yo().nombre); };
function aplicarTema(t){ try{ localStorage.setItem('trato_crm_tema',t); }catch(e){} if(t==='auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme=t; }
ACT.tema=()=>{ const t=document.documentElement.dataset.theme||'auto'; const n=t==='auto'?'dark':t==='dark'?'light':'auto'; aplicarTema(n); pintarMarco(); toast('Tema: '+(n==='light'?'claro':n==='dark'?'oscuro':'automático (el del sistema)')); };

/* recordatorios de actividades (dentro de la app, mientras esté abierta) */
function revisarRecordatorios(){ if(!S||!yo()) return; let vistos; try{ vistos=JSON.parse(localStorage.getItem('trato_crm_rec')||'[]'); }catch(e){ vistos=[]; } const ahora=new Date(), h=hoy(), nuevos=[];
  S.actividades.forEach(a=>{ if(a.estado!=='pendiente'||!a.recordatorio||a.responsableId!==yo().id||a.fecha<h) return; const t=new Date(a.fecha+'T'+(a.hora||'09:00')+':00'); const key=a.id+'|'+a.fecha+'|'+(a.hora||''); if(ahora>=new Date(t-a.recordatorio*60000)&&!vistos.includes(key)) nuevos.push({a,key}); });
  if(!nuevos.length) return; let box=$('#recs'); if(!box){ box=document.createElement('div'); box.id='recs'; box.setAttribute('role','region'); box.setAttribute('aria-label','Recordatorios'); document.body.appendChild(box); }
  nuevos.slice(0,4).forEach(({a,key})=>{ vistos.push(key); const d=document.createElement('div'); d.className='rec'; d.innerHTML=`<span class="ai ${a.tipo}">${ico(a.tipo)}</span><div><b>${a.fecha===h?'Hoy':fechaCorta(a.fecha)}${a.hora?' '+a.hora:''} · ${esc(a.titulo)}</b><small>${esc(cliNom(a.clienteId))}</small></div><button class="btn sm" data-act="act-ver" data-id="${a.id}">Abrir</button><button class="btn sm ghost" data-act="rec-x" aria-label="Descartar recordatorio">${ico('x')}</button>`; box.appendChild(d); });
  try{ localStorage.setItem('trato_crm_rec',JSON.stringify(vistos.slice(-300))); }catch(e){} }
ACT['rec-x']=el=>{ const r=el.closest('.rec'); if(r) r.remove(); };
document.addEventListener('click',e=>{ if(e.target.closest('#recs [data-act="act-ver"]')){ const r=e.target.closest('.rec'); setTimeout(()=>r&&r.remove(),0); } });

/* sincronización entre pestañas: si otra pestaña guardó, se toma ese estado */
let _syncPend=false;
addEventListener('storage',e=>{ if(e.key!==LS_KEY||!e.newValue||!S||BLOQUEO) return; let o; try{ o=JSON.parse(e.newValue); }catch(x){ return; } if(!o||o.v!==1) return; S=preparar(o); indexar(); const a=document.activeElement; if($('#ov')||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))){ _syncPend=true; return; } refrescar(); });
document.addEventListener('focusout',()=>{ if(_syncPend) setTimeout(()=>{ const a=document.activeElement; if(_syncPend&&!$('#ov')&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))){ _syncPend=false; refrescar(); } },50); });

function pantallaError(raw){ BLOQUEO=true; document.body.innerHTML=`<div class="fatal"><h1>No se pudieron leer los datos guardados</h1><p>Hay información guardada en este navegador pero está dañada. No se borró nada ni se va a sobrescribir hasta que decidas.</p><div class="bar"><button class="btn pri" id="bk">Descargar copia de los datos dañados</button><button class="btn bad-o" id="rs">Empezar de cero con datos de demostración</button></div></div>`;
  $('#bk').onclick=()=>bajar('trato-crm-datos-danados.json',new Blob([raw],{type:'application/json'})); $('#rs').onclick=()=>{ if(confirm('¿Empezar de cero? Descargá antes la copia si querés conservar algo.')){ try{ localStorage.removeItem(LS_KEY); }catch(e){} location.reload(); } }; }
document.addEventListener('DOMContentLoaded',()=>{
  const c=cargar(); if(c.raw){ pantallaError(c.raw); return; }
  if(c.o){ S=preparar(c.o); indexar(); } else { datosDemo(); indexar(); }
  if(!yo()){ const a=S.usuarios.find(u=>u.activo&&u.rol==='admin')||S.usuarios.find(u=>u.activo); if(!a){ pantallaError(JSON.stringify(c.o||{})); return; } entrarComo(a.id); }
  try{ UI.rail=localStorage.getItem('trato_crm_rail')||'auto'; }catch(e){} indexar(); $('#side').innerHTML=barraLateral(); render(true); revisarRecordatorios(); setInterval(revisarRecordatorios,60000); setInterval(()=>{ if(!$('#ov')&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))&&['panel','actividades'].includes(UI.vista)&&document.visibilityState==='visible') refrescar(); },5*60000);
});
addEventListener('hashchange',()=>{ if(S&&yo()){ render(true); scrollTo(0,0); } });
