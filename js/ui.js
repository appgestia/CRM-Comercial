/* Trato CRM · Interfaz: estado de pantalla, diálogos, formularios, tablas, gráficos y exportación. */
'use strict';
const UI={vista:'panel',arg:null,
  f:{cli:{q:'',est:'activos',rubro:'',resp:'',tag:''},opp:{q:'',est:'abierta',etapa:'',resp:''},pre:{q:'',est:'',resp:''},act:{q:'',est:'pendientes',tipo:'',resp:''},tab:{q:'',resp:''},kan:{q:'',resp:''}},
  ord:{},pag:{},por:{},cap:{},_ch:{},rail:'auto',tab:{cli:'resumen',opp:'resumen',rep:'ventas',eq:'usuarios',aj:'empresa'},
  panel:{per:'mes',resp:''},equipo:{per:'6m'},rep:{per:'6m',desde:'',hasta:'',resp:''},agenda:{modo:'mes',fecha:hoy(),resp:''}};
const ACT={},FILL={},LIVE={},CHG={},VIEWS={},AFTER={}; let _raf=0, _toast=null;
const gp=p=>p.split('.').reduce((o,k)=>o[k],UI);
const sp=(p,v)=>{const a=p.split('.'),k=a.pop();a.reduce((o,x)=>o[x],UI)[k]=v;};
const opts=(arr,cur,vacio)=>(vacio!=null?`<option value="">${esc(vacio)}</option>`:'')+arr.map(o=>{const v=typeof o==='object'?o.v:o,t=typeof o==='object'?o.t:o;return `<option value="${esc(v)}" ${String(cur)===String(v)?'selected':''}>${esc(t)}</option>`}).join('');
const vacioHtml=(t,sub)=>`<div class="empty"><b>${esc(t)}</b>${sub?`<span>${sub}</span>`:''}</div>`;
const ICON={panel:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 clientes:'<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="8" r="3.5"/><path d="M21 20v-1.5a4 4 0 0 0-3-3.9M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/>',
 pipeline:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="10" rx="1.5"/><rect x="16" y="4" width="5" height="13" rx="1.5"/>',
 oportunidades:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
 actividades:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 presupuestos:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
 equipo:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M19 4l1.2 1.2L22 3.4"/>',
 reportes:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',ajustes:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 llamada:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
 correo:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',reunion:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 19a6 6 0 0 1 12 0M15 14.5a4.5 4.5 0 0 1 6 4.5"/>',tarea:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
 mas:'<path d="M12 5v14M5 12h14"/>',buscar:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',descargar:'<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',imprimir:'<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',alerta:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.1"/>',
 nota:'<path d="M5 4h11l4 4v12H5z"/><path d="M8 12h8M8 16h5"/>',archivo:'<path d="m20 12-8.5 8.5a5.5 5.5 0 0 1-8-8L12 4a3.7 3.7 0 0 1 5.3 5.2L9 17.5a1.8 1.8 0 0 1-2.6-2.6L14 7.3"/>',
 cliente:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',opp:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',pre:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',etapa:'<path d="M4 12h13m-4-4 4 4-4 4"/>',ganada:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',perdida:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',editar:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',flecha:'<path d="m9 6 6 6-6 6"/>',sol:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'};
const ico=(k,c)=>`<svg viewBox="0 0 24 24" class="ic ${c||''}" aria-hidden="true">${ICON[k]||''}</svg>`;
const TIPO_EV={cliente_alta:'cliente',cliente_edit:'editar',cliente_baja:'x',contacto:'cliente',opp_alta:'opp',opp_etapa:'etapa',opp_resp:'cliente',opp_importe:'opp',opp_ganada:'ganada',opp_perdida:'perdida',opp_reabierta:'etapa',opp_baja:'x',nota:'nota',act_alta:'actividades',act_hecha:'check',act_cancel:'x',pre_alta:'pre',pre_estado:'pre',pre_version:'pre',archivo:'archivo'};

/* ---------- avisos y diálogos ---------- */
function toast(msg,malo){ const o=$('#toast'); if(o) o.remove(); const t=document.createElement('div'); t.id='toast'; t.className='toast'+(malo?' bad':''); t.setAttribute('role',malo?'alert':'status'); t.textContent=msg; document.body.appendChild(t); clearTimeout(_toast); _toast=setTimeout(()=>t.remove(),malo?5500:2800); }
function avisoGuardado(ok){ let b=$('#guarderr'); if(ok){ if(b){ b.remove(); toast('Los datos se volvieron a guardar'); } return; } if(b) return; b=document.createElement('div'); b.id='guarderr'; b.className='guarderr'; b.setAttribute('role','alert');
  b.innerHTML='<div><b>No se están guardando los cambios.</b> El navegador no tiene lugar o no lo permite. Descargá un respaldo ahora para no perder lo último.</div><button class="btn sm" data-act="resp-exp">Descargar respaldo</button>'; document.body.appendChild(b); }
let _foco=null;
function abrir(titulo,html,o={}){ cerrar(true); _foco=document.activeElement; const ov=document.createElement('div'); ov.className='ov'; ov.id='ov';
  ov.innerHTML=`<div class="md ${o.xl?'xl':o.wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><h2>${esc(titulo)}</h2><div id="mdb">${html}</div>${o.foot?`<div class="foot">${o.foot}</div>`:''}</div>`;
  ov.addEventListener('mousedown',e=>{ if(e.target===ov) cerrar(); }); document.body.appendChild(ov); document.body.classList.add('modal-on');
  const f=ov.querySelector('input:not([readonly]):not([type=checkbox]):not([type=hidden]),select,textarea'); if(f&&!o.noFocus) f.focus(); }
function cerrar(rapido){ const o=$('#ov'); if(!o) return; o.removeAttribute('id'); if(rapido) o.remove(); else { o.classList.add('out'); setTimeout(()=>o.remove(),130); } document.body.classList.remove('modal-on'); if(_foco&&_foco.focus&&document.contains(_foco)&&!rapido) try{_foco.focus();}catch(e){} }
ACT.cerrar=()=>cerrar();
function confirmar(msg,onYes,txt='Confirmar',malo=true,titulo='Confirmar'){ abrir(titulo,`<p class="mt0">${msg}</p>`,{foot:`<button class="btn" data-act="cerrar">Cancelar</button><button class="btn ${malo?'bad':'pri'}" id="yes">${esc(txt)}</button>`}); $('#yes').onclick=()=>{ cerrar(true); try{ onYes(); }catch(e){ toast(e.message||'No se pudo completar',true); console.error(e); } }; $('#yes').focus(); }
function ejecutar(fn,okMsg){ try{ const r=fn(); if(okMsg) toast(okMsg); refrescar(); return r; }catch(e){ toast(e.message||'Ocurrió un problema',true); if(!e.campo) console.error(e); refrescar(); } }

/* ---------- formularios en modal ---------- */
function combo(n,items,val,ph){ const it=items.find(x=>String(x.v)===String(val)); return `<div class="cb" data-n="${n}"><input type="text" class="cbq" placeholder="${esc(ph||'Escribí para buscar…')}" value="${esc(it?it.t:'')}" autocomplete="off" role="combobox" aria-expanded="false"><input type="hidden" name="${n}" value="${esc(val||'')}"><div class="cbl" hidden></div></div>`; }
const COMBOS={};
function campoHtml(c,v){ const h=campoHtml0(c,v); return c.pane?h.replace(/^<(\w+)/,'<$1 data-pane="'+c.pane+'"'):h; }
function campoHtml0(c,v){ const id='f_'+c.n, val=v==null?(c.def!=null?c.def:''):v; let inner;
  if(c.t==='sec') return `<h3 class="sec full">${esc(c.l)}</h3>`;
  if(c.t==='html') return c.h;
  if(c.t==='check') return `<label class="field inline ${c.full?'full':''}"><input type="checkbox" name="${c.n}" id="${id}" ${val?'checked':''}> ${esc(c.l)}</label>`;
  if(c.t==='select') inner=`<select name="${c.n}" id="${id}" ${c.live?`data-live="${c.live}"`:''}>${opts(c.o||[],val,c.vacio)}</select>`;
  else if(c.t==='combo'){ COMBOS[c.n]=c.items; inner=combo(c.n,c.items,val,c.ph); }
  else if(c.t==='area') inner=`<textarea name="${c.n}" id="${id}" rows="${c.rows||3}" maxlength="${c.max||2000}">${esc(val)}</textarea>`;
  else inner=`<input type="${c.t==='date'?'date':c.t==='time'?'time':'text'}" name="${c.n}" id="${id}" value="${esc(c.t==='num'&&val!==''?String(val).replace('.',','):val)}" ${c.t==='num'?'inputmode="decimal"':''} ${c.t==='email'?'inputmode="email"':''} ${c.t==='tel'?'inputmode="tel"':''} ${c.min&&c.t==='date'?`min="${c.min}"`:''} ${c.live?`data-live="${c.live}"`:''} ${c.ph?`placeholder="${esc(c.ph)}"`:''} ${c.ro?'readonly':''} maxlength="${c.max||200}">`;
  return `<label class="field ${c.full?'full':''}"><span>${esc(c.l)}${c.req?' <i>*</i>':''}</span>${inner}${c.hint!=null?`<small class="hint">${c.hint}</small>`:''}</label>`; }
function leerForm(campos,form){ const d={}; for(const c of campos){ if(c.t==='sec'||c.t==='html') continue; const el=form.elements[c.n]; if(!el) continue; if(c.t==='check'){ d[c.n]=el.checked; continue; }
    const raw=el.value.trim(); if(c.req&&raw==='') throw bad(c.n,'Completá «'+c.l+'».');
    if(c.t==='num'){ if(raw===''){ d[c.n]=''; continue; } const v=num(raw); if(v==null) throw bad(c.n,'«'+c.l+'» tiene que ser un número (por ejemplo 1250,50).'); if(c.min!=null&&v<c.min) throw bad(c.n,'«'+c.l+'» no puede ser menor a '+c.min+'.'); d[c.n]=v; } else d[c.n]=raw; }
  return d; }
function formModal(titulo,campos,vals,onSave,o={}){
  abrir(titulo,`<form id="frm" class="frm ${o.xl?'c3':''}" autocomplete="off" novalidate>${o.panes?`<div class="panes full" role="tablist">${o.panes.map(([k,t])=>`<button type="button" role="tab" data-act="pane" data-p="${k}">${t}</button>`).join('')}</div>`:''}${o.pre||''}${campos.map(c=>campoHtml(c,vals[c.n])).join('')}</form><div class="ferrg" id="err" role="alert"></div>`,
    {wide:o.wide,xl:o.xl,foot:(o.foot||'')+`<button class="btn" data-act="cerrar" type="button">Cancelar</button><button class="btn pri" id="okb" type="button">${o.okText||'Guardar'}</button>`});
  const frm=$('#frm'); if(o.panes) setPane(o.panes[0][0]); const limpia=el=>{ el.removeAttribute('aria-invalid'); const s=$('#e_'+el.name); if(s) s.remove(); };
  frm.addEventListener('input',e=>{ if(e.target.getAttribute&&e.target.getAttribute('aria-invalid')) limpia(e.target); });
  const go=()=>{ $('#err').textContent=''; frm.querySelectorAll('[aria-invalid]').forEach(limpia);
    try{ const r=onSave(leerForm(campos,frm),frm); if(r!==false) cerrar(true); }catch(err){ const el=err.campo&&frm.elements[err.campo];
      if(el){ const pn=el.closest('[data-pane]'); if(pn) setPane(pn.dataset.pane); const vis=el.type==='hidden'?el.parentElement.querySelector('.cbq'):el; (vis||el).setAttribute('aria-invalid','true'); (vis||el).insertAdjacentHTML('afterend',`<span class="ferr" id="e_${err.campo}">${esc(err.message)}</span>`); if(vis) vis.focus(); }
      else $('#err').textContent=err.message; if(!err.campo) console.error(err); } };
  $('#okb').onclick=go; frm.addEventListener('submit',e=>{e.preventDefault();go();}); }

function setPane(p){ $$('#frm [data-pane]').forEach(e=>e.classList.toggle('off',e.dataset.pane!==p)); $$('#frm .panes button').forEach(b=>{ b.classList.toggle('on',b.dataset.p===p); b.setAttribute('aria-selected',b.dataset.p===p); }); }
ACT.pane=el=>setPane(el.dataset.p);
/* combo con búsqueda */
document.addEventListener('input',e=>{ const q=e.target.closest&&e.target.closest('.cbq'); if(!q) return; const cb=q.closest('.cb'), h=cb.querySelector('input[type=hidden]'); h.value=''; cbPintar(cb,q.value); });
document.addEventListener('focusin',e=>{ const q=e.target.closest&&e.target.closest('.cbq'); if(q) cbPintar(q.closest('.cb'),q.value&&!q.closest('.cb').querySelector('input[type=hidden]').value?q.value:''); });
function cbPintar(cb,t){ const items=COMBOS[cb.dataset.n]||[], l=cb.querySelector('.cbl'), n=norm(t); const r=items.filter(i=>!n||norm(i.t+' '+(i.s||'')).includes(n)).slice(0,30);
  l.innerHTML=r.length?r.map(i=>`<button type="button" class="cbo" data-v="${esc(i.v)}" data-t="${esc(i.t)}"><b>${esc(i.t)}</b>${i.s?`<small>${esc(i.s)}</small>`:''}</button>`).join(''):'<div class="cbn">Sin resultados</div>'; l.hidden=false; cb.querySelector('.cbq').setAttribute('aria-expanded','true'); }
document.addEventListener('mousedown',e=>{ const o=e.target.closest&&e.target.closest('.cbo'); if(o){ e.preventDefault(); const cb=o.closest('.cb'); cb.querySelector('input[type=hidden]').value=o.dataset.v; cb.querySelector('.cbq').value=o.dataset.t; cb.querySelector('.cbl').hidden=true; cb.querySelector('.cbq').removeAttribute('aria-invalid'); const er=$('#e_'+cb.dataset.n); if(er) er.remove();
    const h=cb.querySelector('input[type=hidden]'); h.dispatchEvent(new Event('change',{bubbles:true})); return; }
  $$('.cbl').forEach(l=>{ if(!l.closest('.cb').contains(e.target)) l.hidden=true; }); });

/* ---------- eventos globales ---------- */
document.addEventListener('click',e=>{ const el=e.target.closest('[data-act]'); if(!el) return; const a=ACT[el.dataset.act]; if(!a) return; try{ a(el,e); }catch(err){ toast(err.message||'Ocurrió un problema',true); console.error(err); } });
document.addEventListener('input',e=>{ const el=e.target; if(el.dataset&&el.dataset.bind){ sp(el.dataset.bind,el.type==='checkbox'?el.checked:el.value); UI.pag={}; if(FILL[UI.vista]){ cancelAnimationFrame(_raf); _raf=requestAnimationFrame(()=>reflow(FILL[UI.vista])); } }
  if(el.dataset&&el.dataset.live&&LIVE[el.dataset.live]) LIVE[el.dataset.live](el,e); });
document.addEventListener('change',e=>{ const el=e.target; if(el.dataset&&el.dataset.bind&&el.tagName==='SELECT'){ sp(el.dataset.bind,el.value); UI.pag={}; if(FILL[UI.vista]) reflow(FILL[UI.vista]); else refrescar(); }
  if(el.dataset&&el.dataset.chg&&CHG[el.dataset.chg]){ try{ CHG[el.dataset.chg](el,e); }catch(err){ toast(err.message,true); } }
  if(el.dataset&&el.dataset.live&&LIVE[el.dataset.live]&&el.type==='hidden') LIVE[el.dataset.live](el,e); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ cerrar(); $$('.cbl').forEach(l=>l.hidden=true); const m=$('#side.abierta'); if(m) ACT.menu(); }
  if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.act&&!e.target.matches('button,a,input,select,textarea,summary,label')){ e.preventDefault(); e.target.click(); } });
new MutationObserver(()=>{ $$('[data-act]:not([tabindex])').forEach(el=>{ if(!el.matches('button,a,input,select,textarea,summary,label')) el.tabIndex=0; }); }).observe(document.body,{childList:true,subtree:true});

/* ---------- piezas de pantalla ---------- */
const encab=(t,sub,acc)=>`<div class="head"><div><h1>${esc(t)}</h1>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="bar">${acc||''}</div></div>`;
const tabsH=(lista,cur,fn)=>`<div class="tabs" role="tablist">${lista.map(([k,t,n])=>`<button role="tab" aria-selected="${cur===k}" class="${cur===k?'on':''}" data-act="${fn}" data-t="${k}">${t}${n!=null?` <span class="cn">${n}</span>`:''}</button>`).join('')}</div>`;
const pill=(k,t)=>`<span class="pill ${k}">${esc(t)}</span>`;
const avatar=(uid,sm)=>{ const u=IDX.usr[uid]; return u?`<span class="av ${sm?'sm':''}" style="--c:${u.color}" title="${esc(u.nombre)}">${esc(iniciales(u.nombre))}</span>`:'<span class="av sm">?</span>'; };
const avatarCli=c=>`<span class="av cli ${c.tipo}" aria-hidden="true">${esc(iniciales(c.nombre))}</span>`;
const etaPill=id=>{ const e=IDX.eta[id]; return e?`<span class="eta" style="--c:${e.color}">${esc(e.nombre)}</span>`:''; };
const estPill=o=>o.estado==='ganada'?pill('good','Ganada'):o.estado==='perdida'?pill('bad','Perdida'):etaPill(o.etapaId);
const kpi=(k,v,d,cls,act)=>`<${act?`button type="button" data-act="${act}"`:'div'} class="kpi ${cls||''}"><span class="k">${k}</span><span class="v">${v}</span>${d?`<span class="d">${d}</span>`:''}</${act?'button':'div'}>`;
const linkCli=id=>IDX.cli[id]?`<a href="#cliente/${id}" class="lnk">${esc(IDX.cli[id].nombre)}</a>`:'—';
const linkOpp=o=>`<a href="#opp/${o.id}" class="lnk">${esc(o.titulo)}</a>`;
const selUsuarios=(cur,vacio,soloAct=true)=>opts(S.usuarios.filter(u=>!soloAct||u.activo||u.id===cur).map(u=>({v:u.id,t:u.nombre+(u.activo?'':' (inactivo)')})),cur,vacio);
const respSelect=(bind,cur)=>verTodo()?`<select data-bind="${bind}" aria-label="Vendedor">${opts(S.usuarios.filter(u=>u.activo||u.id===cur).map(u=>({v:u.id,t:u.nombre})),cur,'Todos los vendedores')}</select>`:'';
const searchBox=(bind,val,ph)=>`<label class="srch">${ico('buscar')}<input type="search" data-bind="${bind}" value="${esc(val)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"></label>`;
function vencTxt(f){ if(!f) return ''; const d=difDias(f,hoy()); return d<0?`<span class="venc bad">venció hace ${-d} d</span>`:d===0?'<span class="venc warn">hoy</span>':d===1?'<span class="venc">mañana</span>':`<span class="venc">en ${d} d</span>`; }

/* tablas ordenables y paginadas (en celular cada fila es una tarjeta) */
const cmp=(a,b)=>typeof a==='number'&&typeof b==='number'?a-b:String(a==null?'':a).localeCompare(String(b==null?'':b),'es',{numeric:true,sensitivity:'base'});
const modoFijo=()=>matchMedia('(min-width:861px) and (min-height:600px)').matches;
function tabla(key,cols,rows,o={}){ const st=UI.ord[key]; let L=rows; if(st){ const c=cols.find(x=>x.k===st.k); if(c&&c.v) L=[...rows].sort((a,b)=>cmp(c.v(a),c.v(b))*st.d); }
  const per=UI.por[key]||(modoFijo()?8:10), tp=Math.max(1,Math.ceil(L.length/per)); let pg=Math.min(UI.pag[key]||1,tp); UI.pag[key]=pg; const vis=L.slice((pg-1)*per,pg*per);
  if(!L.length) return o.vacio||vacioHtml('No hay resultados','Probá con otros filtros.');
  const th=cols.map(c=>`<th ${c.n?'class="n"':''} ${c.v?`aria-sort="${st&&st.k===c.k?(st.d>0?'ascending':'descending'):'none'}" data-act="ord" data-key="${key}" data-k="${c.k}" tabindex="0"`:''}>${c.t}</th>`).join('');
  const tb=vis.map(r=>`<tr data-it ${o.fila?`class="click" data-act="${o.fila}" data-id="${esc(r.id)}"`:''}>${cols.map(c=>`<td ${c.n?'class="n"':''} data-l="${esc(c.l!=null?c.l:c.t)}">${c.h(r)}</td>`).join('')}</tr>`).join('');
  return `<div class="fitbox" data-fit="${key}"><div class="fitin"><div class="tw"><table class="tcards"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>${paginador(key,pg,tp,L.length,per)}</div></div>`; }
/* lista paginada que se adapta al alto disponible (ul, ol o div) */
function fitList(key,items,o={}){ if(!items.length) return o.vacio||vacioHtml('Sin elementos'); const per=UI.por[key]||o.def||(modoFijo()?5:10), tp=Math.max(1,Math.ceil(items.length/per)); let pg=Math.min(UI.pag[key]||1,tp); UI.pag[key]=pg;
  const vis=items.slice((pg-1)*per,pg*per).map(h=>h.replace(/^<(\w+)/,'<$1 data-it')), tag=o.tag||'ul';
  return `<div class="fitbox" data-fit="${key}"><div class="fitin"><${tag} class="${o.cls||'lista'}">${vis.join('')}</${tag}>${paginador(key,pg,tp,items.length,per,o.compact)}</div></div>`; }
function paginador(key,pg,tp,total,per,compact){ if(compact) return tp<=1?'<div class="pag c"></div>':`<div class="pag c"><button class="btn sm" data-act="pag" data-key="${key}" data-p="${pg-1}" ${pg<=1?'disabled':''} aria-label="Anterior">‹</button><span>${pg}/${tp}</span><button class="btn sm" data-act="pag" data-key="${key}" data-p="${pg+1}" ${pg>=tp?'disabled':''} aria-label="Siguiente">›</button></div>`;
  if(tp<=1) return `<div class="pag"><span>${total} resultado${total===1?'':'s'}</span></div>`; const a=(pg-1)*per+1, b=Math.min(total,pg*per); const nums=[]; for(let i=1;i<=tp;i++) if(i===1||i===tp||Math.abs(i-pg)<=1) nums.push(i); else if(nums[nums.length-1]!=='…') nums.push('…');
  return `<div class="pag"><span>${a}–${b} de ${total}</span><div class="pg"><button class="btn sm" data-act="pag" data-key="${key}" data-p="${pg-1}" ${pg<=1?'disabled':''} aria-label="Página anterior">‹</button>${nums.map(n=>n==='…'?'<span class="dots">…</span>':`<button class="btn sm ${n===pg?'pri':''}" data-act="pag" data-key="${key}" data-p="${n}" ${n===pg?'aria-current="page"':''}>${n}</button>`).join('')}<button class="btn sm" data-act="pag" data-key="${key}" data-p="${pg+1}" ${pg>=tp?'disabled':''} aria-label="Página siguiente">›</button></div></div>`; }
/* mide el espacio real de cada contenedor y calcula cuántos elementos entran sin barra de desplazamiento */
function ajustar(){ if(!modoFijo()) return false; let cambio=false;
  $$('.fitbox').forEach(c=>{ const key=c.dataset.fit, inn=c.firstElementChild, its=$$('[data-it]',inn); if(!its.length||!c.clientHeight) return; const alt=its.map(e=>e.offsetHeight), mx=Math.max(...alt), gap=parseFloat(getComputedStyle(its[0].parentElement).rowGap)||0;
    const usado=inn.offsetHeight-(alt.reduce((x,y)=>x+y,0)+gap*(its.length-1)); let n=Math.max(1,Math.floor((c.clientHeight-usado-2+gap)/(mx+gap))); const cur=UI.por[key];
    if(inn.offsetHeight>c.clientHeight+1){ if(cur!=null&&n>=cur) n=Math.max(1,cur-1); UI.cap[key]=n; } else if(cur!=null&&UI.cap[key]!=null) n=Math.min(n,UI.cap[key]);
    if(cur!==n){ UI.por[key]=n; cambio=true; } });
  return cambio; }
function chartBox(id,fn,cls){ UI._ch[id]=fn; return `<div class="cbody ${cls||''}" data-chart="${id}"></div>`; }
function pintarCharts(){ $$('[data-chart]').forEach(e=>{ const f=UI._ch[e.dataset.chart]; if(f&&e.clientWidth>40) e.innerHTML=f(Math.round(e.clientWidth),Math.max(120,Math.round(e.clientHeight))); }); }
function reflow(fn){ fn(); pintarCharts(); let n=0; while(n++<5&&ajustar()){ fn(); pintarCharts(); } }
let _rz=0; addEventListener('resize',()=>{ clearTimeout(_rz); _rz=setTimeout(()=>{ UI.cap={}; UI.por={}; if(typeof S!=='undefined'&&S&&!$('#ov')&&typeof refrescar==='function') refrescar(); },180); });
ACT.ord=el=>{ const k=el.dataset.key, c=el.dataset.k, s=UI.ord[k]; UI.ord[k]=s&&s.k===c?{k:c,d:-s.d}:{k:c,d:1}; FILL[UI.vista]?reflow(FILL[UI.vista]):refrescar(); };
ACT.pag=el=>{ UI.pag[el.dataset.key]=+el.dataset.p; FILL[UI.vista]?reflow(FILL[UI.vista]):refrescar(); };

/* ---------- gráficos SVG ---------- */
function chartBars(labels,series,o={}){ const W=o.w||640,H=(o.h||220)-(series.length>1?26:0),pl=44,pr=8,pt=12,pb=28, iw=W-pl-pr, ih=H-pt-pb; const mx=Math.max(1,...series.flatMap(s=>s.vals))*1.08; const f=o.fmt||moneyK;
  const gw=iw/labels.length, bw=Math.min(34,(gw*.72)/series.length); let g=''; for(let i=0;i<=4;i++){ const y=pt+ih-ih*i/4; g+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" class="gl"/><text x="${pl-6}" y="${y+4}" class="gt" text-anchor="end">${f(mx*i/4)}</text>`; }
  let b=''; labels.forEach((l,i)=>{ const cx=pl+gw*i+gw/2; series.forEach((s,j)=>{ const v=s.vals[i], h=ih*v/mx, x=cx-(bw*series.length)/2+j*bw; b+=`<rect x="${x+1}" y="${pt+ih-h}" width="${bw-2}" height="${Math.max(h,v>0?1.5:0)}" rx="3" fill="${s.color}"><title>${esc(s.name)} · ${esc(l)}: ${esc(f(v))}</title></rect>`; }); b+=`<text x="${cx}" y="${H-9}" class="gt" text-anchor="middle">${esc(l)}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(o.aria||'Gráfico de barras')}">${g}${b}</svg>${series.length>1?`<div class="leg">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`:''}`; }
function chartLine(labels,vals,o={}){ const W=o.w||640,H=o.h||200,pl=40,pr=14,pt=14,pb=28, iw=W-pl-pr, ih=H-pt-pb; const mx=o.max||Math.max(1,...vals)*1.1; const f=o.fmt||(v=>fmt(v)); const x=i=>pl+(labels.length<2?iw/2:iw*i/(labels.length-1)), y=v=>pt+ih-ih*v/mx;
  let g=''; for(let i=0;i<=4;i++){ const yy=pt+ih-ih*i/4; g+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" class="gl"/><text x="${pl-6}" y="${yy+4}" class="gt" text-anchor="end">${f(mx*i/4)}</text>`; }
  const pts=vals.map((v,i)=>[x(i),y(v)]), d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' '); const area=pts.length>1?d+` L${pts[pts.length-1][0]} ${pt+ih} L${pts[0][0]} ${pt+ih}Z`:'';
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(o.aria||'Gráfico de línea')}">${g}${area?`<path d="${area}" class="ar"/>`:''}<path d="${d}" class="ln"/>${pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.6" class="pt"><title>${esc(labels[i])}: ${esc(f(vals[i]))}</title></circle>`).join('')}${labels.map((l,i)=>`<text x="${x(i)}" y="${H-9}" class="gt" text-anchor="middle">${esc(l)}</text>`).join('')}</svg>`; }
function hbars(items,o={}){ const mx=Math.max(1,...items.map(i=>i.v)); const f=o.fmt||(v=>fmt(v)); if(!items.length) return vacioHtml('Sin datos en este período');
  const row=i=>`<div class="hb"><span class="hl" title="${esc(i.l)}">${i.html||esc(i.l)}</span><span class="hbar"><i style="width:${Math.max(2,i.v/mx*100)}%;background:${i.color||'var(--accent)'}"></i></span><span class="hv">${esc(i.txt!=null?i.txt:f(i.v))}</span></div>`;
  return o.fit?fitList(o.fit,items.map(row),{tag:'div',cls:'hbs'}):`<div class="hbs">${items.map(row).join('')}</div>`; }

/* ---------- exportación: CSV y Excel (.xlsx real) ---------- */
function bajar(nombre,blob){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }
const celda=v=>{ if(v==null) return ''; const s=typeof v==='number'?String(v).replace('.',','):String(v); return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
function exportarCSV(nombre,filas){ bajar(nombre+'.csv',new Blob(['\ufeff'+filas.map(r=>r.map(celda).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})); }
const _crcT=(()=>{ const t=[]; for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
const crc32=u=>{ let c=-1; for(let i=0;i<u.length;i++) c=_crcT[(c^u[i])&255]^(c>>>8); return (c^-1)>>>0; };
function zip(files){ const enc=new TextEncoder(), parts=[], cen=[]; let off=0; const u16=n=>[n&255,n>>8&255], u32=n=>[n&255,n>>8&255,n>>16&255,n>>>24&255];
  files.forEach(f=>{ const nm=enc.encode(f.name), d=enc.encode(f.data), crc=crc32(d); const h=new Uint8Array([0x50,0x4b,3,4,20,0,0,8,0,0,0,0,0x21,0,...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),0,0]); parts.push(h,nm,d);
    cen.push(new Uint8Array([0x50,0x4b,1,2,20,0,20,0,0,8,0,0,0,0,0x21,0,...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(off)]),nm); off+=h.length+nm.length+d.length; });
  const csz=cen.reduce((a,b)=>a+b.length,0); const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(csz),...u32(off),0,0]); return new Blob([...parts,...cen,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); }
const colL=i=>{ let s=''; i++; while(i>0){ const m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; };
const xesc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
function exportarXLSX(nombre,hojas){ // hojas:[{n:'Nombre',filas:[[...],...]}]; la primera fila es el encabezado
  const sheets=hojas.map(h=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>${h.filas.map((r,i)=>`<row r="${i+1}">${r.map((v,j)=>{ const ref=colL(j)+(i+1); if(v==null||v==='') return ''; return typeof v==='number'&&isFinite(v)?`<c r="${ref}"${i?'':' s="1"'}><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"${i?'':' s="1"'}><is><t xml:space="preserve">${xesc(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`);
  const nm=hojas.map((h,i)=>xesc(h.n.replace(/[\\\/?*\[\]:]/g,' ').slice(0,31)||'Hoja'+(i+1)));
  const files=[{name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`},
   {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
   {name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nm.map((n,i)=>`<sheet name="${n}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`},
   {name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
   {name:'xl/styles.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'}]
   .concat(sheets.map((d,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:d}))); bajar(nombre+'.xlsx',zip(files)); }
function exportar(fmtx,nombre,hojas){ if(fmtx==='csv'){ exportarCSV(nombre,hojas[0].filas); } else exportarXLSX(nombre,hojas); toast('Archivo «'+nombre+'.'+fmtx+'» descargado'); }
const menuExport=(cls)=>`<details class="mnu"><summary class="btn sm">${ico('descargar')} Exportar</summary><div class="mnl"><button data-act="exp" data-f="xlsx" data-w="${cls}">Excel (.xlsx)</button><button data-act="exp" data-f="csv" data-w="${cls}">CSV</button></div></details>`;
function imprimirHtml(html,titulo){ try{ const f=document.createElement('iframe'); f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f); const d=f.contentWindow.document; d.open(); d.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>'+esc(titulo)+'</title></head><body>'+html+'</body></html>'); d.close(); setTimeout(()=>{ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){ toast('Este navegador no permite imprimir desde acá.',true); } setTimeout(()=>f.remove(),2000); },250); }catch(e){ toast('No se pudo preparar la impresión.',true); } }
document.addEventListener('click',e=>{ const d=e.target.closest('details.mnu'); $$('details.mnu[open]').forEach(x=>{ if(x!==d) x.open=false; }); if(e.target.closest('.mnl button')&&d) d.open=false; });
