/* Trato CRM · Núcleo: estado, persistencia, permisos y reglas de negocio. No toca el DOM (salvo avisos de guardado). */
'use strict';
const LS_KEY='trato_crm_v1', LS_SES='trato_crm_sesion', LS_FILE='trato_crm_f_';
const TIPOS_ACT={llamada:'Llamada',correo:'Correo',reunion:'Reunión',tarea:'Tarea'};
const ROLES={admin:'Administrador',gerente:'Gerente comercial',vendedor:'Vendedor'};
const ESTADOS_PRE=['Borrador','Enviado','Aprobado','Rechazado','Vencido'];
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
let S=null, REV=0;
const IDX={cli:{},con:{},opp:{},usr:{},eta:{},pre:{},act:{},eq:{}};

/* ---------- utilidades ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hoy=()=>ymd(new Date());
const horaAhora=()=>new Date().toTimeString().slice(0,5);
const addDias=(f,n)=>{const d=new Date(f+'T12:00:00');d.setDate(d.getDate()+n);return ymd(d)};
const difDias=(a,b)=>Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
const addMeses=(f,n)=>{const d=new Date(f.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+n);return ymd(d).slice(0,7)};
const diasMes=m=>new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();
const validaFecha=f=>/^\d{4}-\d{2}-\d{2}$/.test(f||'')&&ymd(new Date(f+'T12:00:00'))===f;
const fechaTxt=f=>f?f.slice(8,10)+'/'+f.slice(5,7)+'/'+f.slice(0,4):'—';
const fechaCorta=f=>f?f.slice(8,10)+'/'+f.slice(5,7):'';
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const mesTxt=(m,corto)=>{const n=MESES[+m.slice(5,7)-1];return (corto?n.slice(0,3):n)+(corto?' ':' de ')+(corto?m.slice(2,4):m.slice(0,4));};
const diaTxt=f=>{const d=new Date(f+'T12:00:00');return DIAS[d.getDay()]+' '+d.getDate()+' de '+MESES[d.getMonth()];};
const fmt=(n,d=0)=>Number(n||0).toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=n=>(S?S.config.moneda:'$')+' '+fmt(n,0);
const money2=n=>(S?S.config.moneda:'$')+' '+fmt(n,2);
const moneyA=n=>Math.abs(n-Math.round(n))<0.005?money(n):money2(n);
const moneyK=n=>{const a=Math.abs(n),m=S?S.config.moneda:'$';return a>=1e6?m+' '+fmt(n/1e6,1)+' M':a>=1e4?m+' '+fmt(n/1e3,0)+' mil':money(n);};
// números a la argentina: "1.500" = 1500, "1.500,5" = 1500,5
const num=s=>{ if(typeof s==='number') return isFinite(s)?s:null; let t=String(s==null?'':s).trim().replace(/[$%\s]/g,''); if(!t) return null;
  if(t.includes(',')) t=t.replace(/\./g,'').replace(',','.'); else if(/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t=t.replace(/\./g,'');
  if(!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null; const v=parseFloat(t); return isNaN(v)?null:v; };
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const digits=s=>String(s||'').replace(/\D/g,'');
const clean=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
const bad=(campo,msg)=>Object.assign(new Error(msg),{campo});
function sig(k){ S.seq[k]=(S.seq[k]||0)+1; return k+S.seq[k]; }
const iniciales=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const cuitFmt=c=>{const d=digits(c);return d.length===11?d.slice(0,2)+'-'+d.slice(2,10)+'-'+d[10]:c||'';};
function cuitDV(base){ const w=[5,4,3,2,7,6,5,4,3,2]; let s=0; for(let i=0;i<10;i++) s+=+base[i]*w[i]; const r=11-s%11; return r===11?0:r; }
function cuitOk(c){ c=digits(c); if(c.length!==11) return false; const dv=cuitDV(c); return dv<10&&dv===+c[10]; }

/* ---------- estado y persistencia ---------- */
function etapasBase(){ return [
  {id:'ET1',nombre:'Nuevo prospecto',prob:10,tipo:'abierta',color:'#64748B'},
  {id:'ET2',nombre:'Primer contacto',prob:20,tipo:'abierta',color:'#0EA5E9'},
  {id:'ET3',nombre:'Contactado',prob:30,tipo:'abierta',color:'#14B8A6'},
  {id:'ET4',nombre:'Reunión o demostración',prob:50,tipo:'abierta',color:'#6366F1'},
  {id:'ET5',nombre:'Propuesta enviada',prob:65,tipo:'abierta',color:'#A855F7'},
  {id:'ET6',nombre:'En negociación',prob:80,tipo:'abierta',color:'#F59E0B'},
  {id:'ET7',nombre:'Ganado',prob:100,tipo:'ganada',color:'#16A34A'},
  {id:'ET8',nombre:'Perdido',prob:0,tipo:'perdida',color:'#DC2626'}]; }
function vacio(){ return {v:1,
  config:{empresa:'Mi empresa',sub:'',moneda:'$',iva:21,diasVencPresup:15,demo:false,paleta:2,etapaPropuesta:'ET5',
    etapas:etapasBase(),
    motivosPerdida:['Precio','Eligió a la competencia','Sin presupuesto','Sin respuesta','Postergó la decisión','No era el momento','Otro'],
    rubros:['Comercio','Industria','Servicios','Tecnología','Salud','Educación','Construcción','Gastronomía','Agro','Otro'],
    etiquetas:['VIP','Recurrente','Licitación','Referido','Moroso'],
    origenes:['Web','Referido','Llamada en frío','Redes sociales','Evento','Cliente existente','Otro'],
    condiciones:'Forma de pago: 50% anticipado y 50% contra entrega.\nPrecios sujetos a disponibilidad. Validez según fecha de vencimiento.'},
  seq:{},usuarios:[],equipos:[],objetivos:[],clientes:[],contactos:[],oportunidades:[],actividades:[],presupuestos:[],eventos:[],archivos:[]}; }
let _pend=false, BLOQUEO=false;
function escribir(){ _pend=false; if(BLOQUEO||!S) return false; let ok=true;
  try{ localStorage.setItem(LS_KEY,JSON.stringify(S)); }catch(e){ ok=false; }
  S._ok=ok; if(typeof avisoGuardado==='function') avisoGuardado(ok); return ok; }
function guardar(){ REV++; if(_pend) return; _pend=true; queueMicrotask(escribir); }
addEventListener('pagehide',()=>{ if(_pend) escribir(); });
function cargar(){ let raw=null; try{ raw=localStorage.getItem(LS_KEY); }catch(e){ return {}; } if(!raw) return {};
  try{ const o=JSON.parse(raw); if(o&&o.v===1&&Array.isArray(o.clientes)&&o.config) return {o}; }catch(e){} return {raw}; }
const COL_ETA_V1={ET1:['#7C8AA5','#64748B'],ET2:['#5B8DEF','#0EA5E9'],ET3:['#3FA7C4','#14B8A6'],ET4:['#8B6FD6','#6366F1'],ET5:['#D68A2E','#A855F7'],ET6:['#C65F8B','#F59E0B'],ET7:['#1F8F5F','#16A34A'],ET8:['#B4483C','#DC2626']};
const COL_USR=['#2563EB','#7C3AED','#0891B2','#D97706','#DB2777','#16A34A','#475569'], COL_USR_V1={'#3556D6':0,'#C65F8B':1,'#1F8F5F':5,'#D68A2E':3,'#8B6FD6':1,'#3FA7C4':2,'#B4483C':4};
function preparar(o){ const b=vacio(), s=Object.assign(b,o); s.config=Object.assign(b.config,o.config); delete s._ok;
  if(!s.config.paleta){ s.config.paleta=2; s.config.etapas.forEach(e=>{ const m=COL_ETA_V1[e.id]; if(m&&String(e.color).toUpperCase()===m[0]) e.color=m[1]; }); s.usuarios.forEach(u=>{ if(COL_USR_V1[String(u.color).toUpperCase()]!=null) u.color=COL_USR[COL_USR_V1[String(u.color).toUpperCase()]]; }); }
  ['usuarios','equipos','objetivos','clientes','contactos','oportunidades','actividades','presupuestos','eventos','archivos'].forEach(k=>{ if(!Array.isArray(s[k])) s[k]=[]; }); if(!s.seq) s.seq={}; return s; }
function indexar(){ for(const k in IDX) IDX[k]={};
  S.clientes.forEach(x=>IDX.cli[x.id]=x); S.contactos.forEach(x=>IDX.con[x.id]=x); S.oportunidades.forEach(x=>IDX.opp[x.id]=x);
  S.usuarios.forEach(x=>IDX.usr[x.id]=x); S.config.etapas.forEach(x=>IDX.eta[x.id]=x); S.presupuestos.forEach(x=>IDX.pre[x.id]=x);
  S.actividades.forEach(x=>IDX.act[x.id]=x); S.equipos.forEach(x=>IDX.eq[x.id]=x); REV++; }
const cliNom=id=>IDX.cli[id]?IDX.cli[id].nombre:'(cliente eliminado)';
const usrNom=id=>IDX.usr[id]?IDX.usr[id].nombre:'(sin asignar)';
const etaNom=id=>IDX.eta[id]?IDX.eta[id].nombre:'—';
const preNum=p=>'PRE-'+String(p.numero).padStart(4,'0');

/* ---------- sesión y permisos ---------- */
function sesionUid(){ try{ return localStorage.getItem(LS_SES); }catch(e){ return null; } }
function yo(){ const u=IDX.usr[sesionUid()]; return u&&u.activo?u:null; }
function entrarComo(id){ try{ localStorage.setItem(LS_SES,id); }catch(e){} }
const PERM={admin:['todo','config','usuarios','objetivos','borrar','reasignar'],gerente:['todo','objetivos','borrar','reasignar'],vendedor:[]};
const puede=a=>{ const u=yo(); return !!u&&PERM[u.rol].includes(a); };
const verTodo=()=>puede('todo');
const _memo={}; function memo(k,fn){ const m=_memo[k]; if(m&&m.r===REV) return m.v; const v=fn(); _memo[k]={r:REV,v}; return v; }
function misClientes(){ return memo('misCli',()=>{ const me=yo(), s=new Set(); if(!me) return s; S.clientes.forEach(c=>{ if(c.responsableId===me.id) s.add(c.id); }); S.oportunidades.forEach(o=>{ if(o.responsableId===me.id) s.add(o.clienteId); }); return s; }); }
const visCli=c=>verTodo()||misClientes().has(c.id);
const visOpp=o=>o.activo!==false&&(verTodo()||(yo()&&o.responsableId===yo().id));
const visAct=a=>verTodo()||(yo()&&a.responsableId===yo().id);
const visPre=p=>{ if(verTodo()) return true; const me=yo(); if(!me) return false; const o=IDX.opp[p.oppId]; return p.creadoPor===me.id||(o&&o.responsableId===me.id); };
const clientes=(incInact)=>S.clientes.filter(c=>visCli(c)&&(incInact||c.activo!==false));
const opps=()=>S.oportunidades.filter(visOpp);
const acts=()=>S.actividades.filter(visAct);
const pres=()=>S.presupuestos.filter(visPre);
const vendedores=(soloActivos=true)=>S.usuarios.filter(u=>!soloActivos||u.activo);
function exigir(a,msg){ if(!puede(a)) throw new Error(msg||'No tenés permiso para hacer esto.'); }

/* ---------- historial ---------- */
function log(tipo,texto,ref,fecha,hora,uid){ const e=Object.assign({id:sig('EV'),fecha:fecha||hoy(),hora:hora||horaAhora(),usuarioId:uid!==undefined?uid:(yo()?yo().id:null),tipo,texto},ref||{}); S.eventos.push(e); return e; }
const eventosDe=(f)=>S.eventos.filter(f).sort((a,b)=>(b.fecha+b.hora+b.id.length+b.id)<(a.fecha+a.hora+a.id.length+a.id)?-1:1);

/* ---------- clientes ---------- */
function guardarCliente(d,id){
  const emp=d.tipo==='empresa'; if(!['empresa','persona'].includes(d.tipo)) throw bad('tipo','Elegí si es una persona o una empresa.');
  d.nombre=clean(d.nombre); if(!d.nombre) throw bad('nombre',emp?'Completá la razón social.':'Completá nombre y apellido.');
  const email=clean(d.email).toLowerCase(); if(email&&!EMAIL.test(email)) throw bad('email','El correo no es válido (ejemplo: nombre@empresa.com).');
  const cuit=digits(d.cuit); if(cuit&&!cuitOk(cuit)) throw bad('cuit','El '+(emp?'CUIT':'CUIT/CUIL')+' no es válido: revisá los 11 dígitos.');
  const tel=clean(d.telefono); if(tel&&(digits(tel).length<6||digits(tel).length>15)) throw bad('telefono','El teléfono debe tener entre 6 y 15 dígitos.');
  if(d.web&&!/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(clean(d.web))) throw bad('web','El sitio web no es válido.');
  const otros=S.clientes.filter(x=>x.id!==id), ina=x=>x.activo===false?' (está dado de baja: reactivalo desde su ficha)':'';
  let x; if(cuit&&(x=otros.find(o=>digits(o.cuit)===cuit))) throw bad('cuit','Ya existe «'+x.nombre+'» con ese CUIT'+ina(x)+'.');
  if(email&&(x=otros.find(o=>(o.email||'').toLowerCase()===email))) throw bad('email','Ya existe «'+x.nombre+'» con ese correo'+ina(x)+'.');
  if(x=otros.find(o=>norm(o.nombre)===norm(d.nombre)&&o.tipo===d.tipo)) throw bad('nombre','Ya existe «'+x.nombre+'»'+ina(x)+'.');
  if(d.responsableId&&!(IDX.usr[d.responsableId]&&IDX.usr[d.responsableId].activo)) throw bad('responsableId','Elegí un vendedor activo.');
  const et=Array.isArray(d.etiquetas)?d.etiquetas:String(d.etiquetas||'').split(',').map(clean).filter(Boolean);
  let c=id?IDX.cli[id]:null, nuevo=!c;
  if(nuevo){ c={id:sig('C'),creado:hoy(),activo:true,estado:'prospecto'}; S.clientes.push(c); }
  Object.assign(c,{tipo:d.tipo,nombre:d.nombre,fantasia:clean(d.fantasia),cuit:cuit,doc:clean(d.doc),rubro:clean(d.rubro),etiquetas:[...new Set(et)],telefono:tel,email,web:clean(d.web),
    calle:clean(d.calle),ciudad:clean(d.ciudad),provincia:clean(d.provincia),cp:clean(d.cp),origen:clean(d.origen),responsableId:d.responsableId||(yo()?yo().id:''),notas:String(d.notas||'').trim()});
  if(nuevo&&d.estado==='cliente'){ c.estado='cliente'; c.manual=true; }
  indexar(); log(nuevo?'cliente_alta':'cliente_edit',nuevo?'Se registró '+(c.estado==='prospecto'?'el prospecto':'el cliente')+' «'+c.nombre+'».':'Se actualizaron los datos del cliente.',{clienteId:c.id}); guardar(); return c; }
function recalcEstadoCliente(cid){ const c=IDX.cli[cid]; if(!c||c.estado==='inactivo') return; const g=S.oportunidades.some(o=>o.clienteId===cid&&o.estado==='ganada'); const n=g||c.manual?'cliente':'prospecto'; if(c.estado!==n) c.estado=n; }
function convertirCliente(id){ const c=IDX.cli[id]; c.manual=true; c.estado='cliente'; log('cliente_edit','El prospecto pasó a ser cliente.',{clienteId:id}); guardar(); }
function setClienteActivo(id,activo){ const c=IDX.cli[id]; if(!c) throw new Error('El cliente ya no existe.');
  if(!activo){ const ab=S.oportunidades.filter(o=>o.clienteId===id&&o.estado==='abierta'&&o.activo!==false); if(ab.length) throw new Error('No se puede dar de baja: tiene '+ab.length+' oportunidad'+(ab.length>1?'es abiertas':' abierta')+'. Cerralas o reasignalas primero.');
    S.actividades.filter(a=>a.clienteId===id&&a.estado==='pendiente').forEach(a=>{ a.estado='cancelada'; a.cancelada='Baja del cliente'; }); c.activo=false; log('cliente_baja','Se dio de baja al cliente.',{clienteId:id}); }
  else { c.activo=true; log('cliente_alta','Se reactivó al cliente.',{clienteId:id}); }
  guardar(); }
function guardarContacto(d,id){ const cli=IDX.cli[d.clienteId]; if(!cli) throw new Error('El cliente ya no existe.');
  d.nombre=clean(d.nombre); if(!d.nombre) throw bad('nombre','Completá el nombre del contacto.');
  const email=clean(d.email).toLowerCase(); if(email&&!EMAIL.test(email)) throw bad('email','El correo no es válido.');
  const tel=clean(d.telefono); if(tel&&(digits(tel).length<6||digits(tel).length>15)) throw bad('telefono','El teléfono debe tener entre 6 y 15 dígitos.');
  if(!email&&!tel) throw bad('email','Cargá al menos un correo o un teléfono.');
  const otros=S.contactos.filter(x=>x.clienteId===d.clienteId&&x.id!==id&&x.activo!==false), x2=otros.find(x=>norm(x.nombre)===norm(d.nombre)||(email&&(x.email||'').toLowerCase()===email));
  if(x2) throw bad(norm(x2.nombre)===norm(d.nombre)?'nombre':'email','Ya existe el contacto «'+x2.nombre+'» en esta empresa.');
  let c=id?IDX.con[id]:null; if(!c){ c={id:sig('K'),activo:true}; S.contactos.push(c); }
  Object.assign(c,{clienteId:d.clienteId,nombre:d.nombre,cargo:clean(d.cargo),email,telefono:tel,principal:!!d.principal});
  if(c.principal) S.contactos.forEach(x=>{ if(x.clienteId===c.clienteId&&x.id!==c.id) x.principal=false; });
  else if(!S.contactos.some(x=>x.clienteId===c.clienteId&&x.activo!==false&&x.principal)) c.principal=true;
  indexar(); log('contacto','Contacto «'+c.nombre+'» '+(id?'actualizado':'agregado')+'.',{clienteId:c.clienteId}); guardar(); return c; }
function bajaContacto(id){ const c=IDX.con[id]; c.activo=false; if(c.principal){ c.principal=false; const o=S.contactos.find(x=>x.clienteId===c.clienteId&&x.activo!==false&&x.id!==id); if(o) o.principal=true; }
  S.oportunidades.forEach(o=>{ if(o.contactoId===id&&o.estado==='abierta') o.contactoId=''; }); log('contacto','Se quitó el contacto «'+c.nombre+'».',{clienteId:c.clienteId}); guardar(); }
const contactosDe=cid=>S.contactos.filter(c=>c.clienteId===cid&&c.activo!==false).sort((a,b)=>(b.principal?1:0)-(a.principal?1:0)||a.nombre.localeCompare(b.nombre));
function contactoPrincipal(cid){ const l=contactosDe(cid); return l[0]||null; }

/* ---------- oportunidades ---------- */
const etapasAbiertas=()=>S.config.etapas.filter(e=>e.tipo==='abierta');
function guardarOportunidad(d,id){
  const cli=IDX.cli[d.clienteId]; if(!cli) throw bad('clienteId','Elegí el cliente o prospecto de la oportunidad.');
  if(cli.activo===false) throw bad('clienteId','El cliente está dado de baja. Reactivalo para crearle oportunidades.');
  d.titulo=clean(d.titulo); if(!d.titulo) throw bad('titulo','Completá un título (ej. «Licencias anuales»).');
  const imp=num(d.importe); if(imp==null||imp<=0) throw bad('importe','Ingresá un importe estimado mayor a cero.'); if(imp>1e12) throw bad('importe','El importe es demasiado grande.');
  const prob=d.probabilidad===''||d.probabilidad==null?null:num(d.probabilidad); if(prob!=null&&(prob<0||prob>100)) throw bad('probabilidad','La probabilidad va de 0 a 100.');
  const resp=IDX.usr[d.responsableId]; if(!resp||!resp.activo) throw bad('responsableId','Asigná un vendedor responsable activo.');
  if(d.fechaSeguimiento&&!validaFecha(d.fechaSeguimiento)) throw bad('fechaSeguimiento','La fecha de seguimiento no es válida.');
  if(d.fechaCierreEst&&!validaFecha(d.fechaCierreEst)) throw bad('fechaCierreEst','La fecha de cierre estimado no es válida.');
  const o0=id?IDX.opp[id]:null, creado=o0?o0.creado:hoy();
  if(d.fechaCierreEst&&d.fechaCierreEst<creado) throw bad('fechaCierreEst','El cierre estimado no puede ser anterior a la creación ('+fechaTxt(creado)+').');
  if(d.fechaSeguimiento&&d.fechaSeguimiento<creado) throw bad('fechaSeguimiento','El seguimiento no puede ser anterior a la creación ('+fechaTxt(creado)+').');
  if(d.contactoId){ const k=IDX.con[d.contactoId]; if(!k||k.clienteId!==d.clienteId) throw bad('contactoId','El contacto no pertenece a este cliente.'); }
  const dup=S.oportunidades.find(x=>x.id!==id&&x.activo!==false&&x.estado==='abierta'&&x.clienteId===d.clienteId&&norm(x.titulo)===norm(d.titulo));
  if(dup&&(!o0||o0.estado==='abierta')) throw bad('titulo','Ya hay una oportunidad abierta de este cliente con ese título.');
  if(o0&&o0.estado!=='abierta'&&!puede('todo')) throw new Error('Una oportunidad cerrada solo puede editarla un gerente o administrador.');
  let o=o0, nueva=!o;
  if(nueva){ const e=IDX.eta[d.etapaId]&&IDX.eta[d.etapaId].tipo==='abierta'?IDX.eta[d.etapaId]:etapasAbiertas()[0]; if(!e) throw new Error('No hay etapas abiertas configuradas.');
    o={id:sig('O'),creado,estado:'abierta',activo:true,etapaId:e.id,etapaDesde:hoy()}; S.oportunidades.push(o); o.probabilidad=prob!=null?prob:e.prob; }
  const antes={imp:o.importe,resp:o.responsableId};
  Object.assign(o,{titulo:d.titulo,clienteId:d.clienteId,contactoId:d.contactoId||'',producto:clean(d.producto),importe:r2(imp),responsableId:d.responsableId,
    fechaSeguimiento:d.fechaSeguimiento||'',fechaCierreEst:d.fechaCierreEst||'',origen:clean(d.origen),descripcion:String(d.descripcion||'').trim()});
  if(prob!=null&&o.estado==='abierta') o.probabilidad=prob;
  if(nueva) log('opp_alta','Se creó la oportunidad «'+o.titulo+'» por '+money(o.importe)+' (responsable: '+resp.nombre+').',{clienteId:o.clienteId,oppId:o.id});
  else { if(antes.imp!==o.importe) log('opp_importe','El importe pasó de '+money(antes.imp)+' a '+money(o.importe)+'.',{clienteId:o.clienteId,oppId:o.id});
    if(antes.resp!==o.responsableId) log('opp_resp','Responsable: de '+usrNom(antes.resp)+' a '+resp.nombre+'.',{clienteId:o.clienteId,oppId:o.id}); }
  indexar(); guardar(); return o; }
function moverOpp(id,etapaId,x){ x=x||{}; const op=IDX.opp[id]; if(!op) throw new Error('La oportunidad ya no existe.');
  if(op.estado!=='abierta') throw new Error('La oportunidad está cerrada. Reabrila para moverla de etapa.');
  const e=IDX.eta[etapaId]; if(!e) throw new Error('La etapa no existe.'); if(e.id===op.etapaId) return op;
  const de=IDX.eta[op.etapaId]||{nombre:'—'}, cierra=e.tipo!=='abierta'; let fecha=hoy();
  if(cierra){ fecha=x.fecha||hoy(); if(!validaFecha(fecha)) throw bad('fecha','Ingresá la fecha de cierre.'); if(fecha>hoy()) throw bad('fecha','La fecha de cierre no puede ser futura.'); if(fecha<op.creado) throw bad('fecha','El cierre no puede ser anterior a la creación ('+fechaTxt(op.creado)+').');
    if(e.tipo==='perdida'&&!clean(x.motivo)) throw bad('motivo','Elegí el motivo de la pérdida.');
    if(x.importe!=null&&x.importe!==''){ const v=num(x.importe); if(v==null||v<=0) throw bad('importe','Ingresá un importe final mayor a cero.'); if(r2(v)!==op.importe){ log('opp_importe','El importe final pasó de '+money(op.importe)+' a '+money(v)+'.',{clienteId:op.clienteId,oppId:op.id}); op.importe=r2(v); } } }
  op.etapaId=e.id; op.etapaDesde=fecha;
  if(!cierra){ op.probabilidad=e.prob; log('opp_etapa','De «'+de.nombre+'» a «'+e.nombre+'».'+(x.nota?' '+clean(x.nota):''),{clienteId:op.clienteId,oppId:op.id}); }
  else { op.estado=e.tipo; op.fechaCierre=fecha; op.probabilidad=e.tipo==='ganada'?100:0; op.motivoCierre=e.tipo==='perdida'?clean(x.motivo):''; op.detalleCierre=clean(x.detalle);
    if(e.tipo==='ganada'){ recalcEstadoCliente(op.clienteId); const c=IDX.cli[op.clienteId]; if(c&&c.activo!==false) c.estado='cliente'; }
    if(x.cancelarAct!==false) S.actividades.forEach(a=>{ if(a.oppId===op.id&&a.estado==='pendiente'){ a.estado='cancelada'; a.cancelada='Oportunidad cerrada'; } });
    log(e.tipo==='ganada'?'opp_ganada':'opp_perdida',e.tipo==='ganada'?'Oportunidad ganada por '+money(op.importe)+'.'+(x.detalle?' '+clean(x.detalle):''):'Oportunidad perdida. Motivo: '+op.motivoCierre+'.'+(x.detalle?' '+clean(x.detalle):''),{clienteId:op.clienteId,oppId:op.id},fecha); }
  guardar(); return op; }
function reabrirOpp(id,etapaId){ const op=IDX.opp[id]; if(!op||op.estado==='abierta') throw new Error('La oportunidad ya está abierta.'); if(!puede('todo')&&!(yo()&&op.responsableId===yo().id)) throw new Error('No tenés permiso para reabrirla.');
  const e=IDX.eta[etapaId]; if(!e||e.tipo!=='abierta') throw bad('etapaId','Elegí la etapa a la que vuelve.'); const cierre=op.estado;
  op.estado='abierta'; op.etapaId=e.id; op.etapaDesde=hoy(); op.probabilidad=e.prob; op.motivoCierre=''; op.detalleCierre=''; op.fechaCierre=''; recalcEstadoCliente(op.clienteId);
  log('opp_reabierta','Se reabrió la oportunidad ('+(cierre==='ganada'?'estaba ganada':'estaba perdida')+') en «'+e.nombre+'».',{clienteId:op.clienteId,oppId:op.id}); guardar(); }
function archivarOpp(id){ exigir('borrar'); const op=IDX.opp[id]; if(op.estado!=='abierta') throw new Error('Las oportunidades cerradas se conservan con su historial.');
  if(S.presupuestos.some(p=>p.oppId===id&&['Enviado','Aprobado'].includes(p.estado))) throw new Error('Tiene presupuestos enviados o aprobados. Cerrala como perdida en lugar de eliminarla.');
  op.activo=false; S.actividades.forEach(a=>{ if(a.oppId===id&&a.estado==='pendiente'){ a.estado='cancelada'; a.cancelada='Oportunidad eliminada'; } }); log('opp_baja','Se eliminó la oportunidad «'+op.titulo+'».',{clienteId:op.clienteId,oppId:id}); guardar(); }
function reasignarOpp(id,uid){ exigir('reasignar'); const op=IDX.opp[id], u=IDX.usr[uid]; if(!u||!u.activo) throw new Error('Elegí un vendedor activo.'); if(op.responsableId===uid) return;
  log('opp_resp','Responsable: de '+usrNom(op.responsableId)+' a '+u.nombre+'.',{clienteId:op.clienteId,oppId:id}); op.responsableId=uid; guardar(); }
const proxSeguimiento=o=>{ const l=S.actividades.filter(a=>a.oppId===o.id&&a.estado==='pendiente').map(a=>a.fecha).sort(); return l[0]||o.fechaSeguimiento||''; };
const diasEnEtapa=o=>difDias(hoy(),o.etapaDesde||o.creado);

/* ---------- notas ---------- */
function agregarNota(texto,ref){ texto=String(texto||'').trim(); if(!texto) throw bad('texto','Escribí la nota.'); if(texto.length>2000) throw bad('texto','La nota es demasiado larga (máximo 2000 caracteres).');
  log('nota',texto,ref); guardar(); }
function borrarNota(id){ const e=S.eventos.find(x=>x.id===id&&x.tipo==='nota'); if(!e) return; if(!puede('borrar')&&!(yo()&&e.usuarioId===yo().id)) throw new Error('Solo podés borrar tus propias notas.'); S.eventos=S.eventos.filter(x=>x!==e); guardar(); }

/* ---------- actividades ---------- */
function estadoAct(a){ if(a.estado!=='pendiente') return a.estado; const h=hoy(); if(a.fecha<h) return 'vencida'; if(a.fecha===h&&a.hora&&a.hora<horaAhora()) return 'vencida'; return 'pendiente'; }
function guardarActividad(d,id){
  if(!TIPOS_ACT[d.tipo]) throw bad('tipo','Elegí el tipo de actividad.'); d.titulo=clean(d.titulo); if(!d.titulo) throw bad('titulo','Completá el asunto de la actividad.');
  if(!validaFecha(d.fecha)) throw bad('fecha','Ingresá una fecha válida.'); if(d.hora&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora)) throw bad('hora','La hora no es válida (formato 14:30).');
  let cid=d.clienteId, op=d.oppId?IDX.opp[d.oppId]:null; if(d.oppId&&!op) throw bad('oppId','La oportunidad ya no existe.'); if(op) cid=op.clienteId;
  if(!cid||!IDX.cli[cid]) throw bad('clienteId','Asociá la actividad a un cliente o a una oportunidad.');
  const u=IDX.usr[d.responsableId]; if(!u||!u.activo) throw bad('responsableId','Asigná un responsable activo.');
  const rec=d.recordatorio===''||d.recordatorio==null?0:num(d.recordatorio); if(rec==null||rec<0) throw bad('recordatorio','Recordatorio no válido.');
  const a0=id?IDX.act[id]:null; if(!a0&&d.fecha<hoy()) throw bad('fecha','La fecha no puede ser anterior a hoy. Para registrar algo ya hecho, usá «Registrar actividad realizada».');
  let a=a0; const nueva=!a; if(nueva){ a={id:sig('A'),estado:'pendiente',creado:hoy(),creadoPor:yo()?yo().id:null}; S.actividades.push(a); }
  Object.assign(a,{tipo:d.tipo,titulo:d.titulo,clienteId:cid,oppId:op?op.id:'',contactoId:d.contactoId||'',responsableId:u.id,fecha:d.fecha,hora:d.hora||'',recordatorio:rec,notas:String(d.notas||'').trim()});
  indexar(); log('act_alta',(nueva?'Se programó ':'Se modificó ')+TIPOS_ACT[a.tipo].toLowerCase()+': «'+a.titulo+'» para el '+fechaTxt(a.fecha)+(a.hora?' '+a.hora:'')+'.',{clienteId:cid,oppId:a.oppId,actId:a.id}); guardar(); return a; }
function registrarRealizada(d){ // actividad que ya ocurrió (llamada hecha, reunión pasada): se guarda completada
  if(!TIPOS_ACT[d.tipo]) throw bad('tipo','Elegí el tipo.'); d.titulo=clean(d.titulo); if(!d.titulo) throw bad('titulo','Completá el asunto.');
  if(!validaFecha(d.fecha)||d.fecha>hoy()) throw bad('fecha','La fecha debe ser hoy o una fecha pasada.'); const op=d.oppId?IDX.opp[d.oppId]:null; const cid=op?op.clienteId:d.clienteId; if(!cid||!IDX.cli[cid]) throw bad('clienteId','Asociala a un cliente o a una oportunidad.');
  const u=IDX.usr[d.responsableId]; if(!u) throw bad('responsableId','Elegí quién la realizó.'); if(!clean(d.resultado)) throw bad('resultado','Contá brevemente cómo resultó.');
  const a={id:sig('A'),tipo:d.tipo,titulo:d.titulo,clienteId:cid,oppId:op?op.id:'',contactoId:d.contactoId||'',responsableId:u.id,fecha:d.fecha,hora:d.hora||'',recordatorio:0,notas:'',estado:'completada',creado:hoy(),creadoPor:yo()?yo().id:null,completada:d.fecha,resultado:clean(d.resultado)};
  S.actividades.push(a); indexar(); log('act_hecha',TIPOS_ACT[a.tipo]+' realizada: «'+a.titulo+'». '+a.resultado,{clienteId:cid,oppId:a.oppId,actId:a.id},d.fecha,a.hora||'12:00'); guardar(); return a; }
function completarAct(id,x){ x=x||{}; const a=IDX.act[id]; if(!a||a.estado!=='pendiente') throw new Error('La actividad ya no está pendiente.'); if(!clean(x.resultado)) throw bad('resultado','Contá brevemente cómo resultó.');
  a.estado='completada'; a.completada=hoy(); a.resultado=clean(x.resultado); log('act_hecha',TIPOS_ACT[a.tipo]+' realizada: «'+a.titulo+'». '+a.resultado,{clienteId:a.clienteId,oppId:a.oppId,actId:a.id}); guardar();
  if(x.proxFecha){ if(!validaFecha(x.proxFecha)||x.proxFecha<hoy()) throw bad('proxFecha','La fecha del próximo seguimiento no es válida.'); return guardarActividad({tipo:x.proxTipo||'tarea',titulo:clean(x.proxTitulo)||'Seguimiento: '+a.titulo,fecha:x.proxFecha,clienteId:a.clienteId,oppId:a.oppId,responsableId:a.responsableId}); } }
function cancelarAct(id,motivo){ const a=IDX.act[id]; if(!a||a.estado!=='pendiente') throw new Error('La actividad ya no está pendiente.'); a.estado='cancelada'; a.cancelada=clean(motivo)||'Cancelada'; log('act_cancel','Se canceló «'+a.titulo+'».',{clienteId:a.clienteId,oppId:a.oppId,actId:a.id}); guardar(); }
function reabrirAct(id){ const a=IDX.act[id]; if(!a||a.estado==='pendiente') return; a.estado='pendiente'; a.resultado=''; a.completada=''; guardar(); }

/* ---------- presupuestos ---------- */
function totalesPre(items,descG,iva){ const lineas=items.map(i=>r2(i.cant*i.precio*(1-(i.dto||0)/100))); const sub=r2(lineas.reduce((a,b)=>a+b,0));
  const desc=r2(sub*(descG||0)/100), base=r2(sub-desc), im=r2(base*(iva||0)/100); return {lineas,sub,desc,base,iva:im,total:r2(base+im)}; }
const estadoPre=p=>p.estado==='Enviado'&&p.vence<hoy()?'Vencido':p.estado;
const totalPre=p=>totalesPre(p.items,p.descG,p.iva).total;
function normItems(items){ if(!Array.isArray(items)||!items.length) throw new Error('Agregá al menos un producto o servicio.');
  return items.map((i,n)=>{ const desc=clean(i.desc), cant=num(i.cant), precio=num(i.precio), dto=i.dto===''||i.dto==null?0:num(i.dto);
    if(!desc) throw Object.assign(new Error('Renglón '+(n+1)+': completá la descripción.'),{campo:'items',fila:n,col:'desc'});
    if(cant==null||cant<=0) throw Object.assign(new Error('Renglón '+(n+1)+': la cantidad debe ser mayor a cero.'),{campo:'items',fila:n,col:'cant'});
    if(precio==null||precio<0) throw Object.assign(new Error('Renglón '+(n+1)+': el precio no es válido.'),{campo:'items',fila:n,col:'precio'});
    if(dto==null||dto<0||dto>100) throw Object.assign(new Error('Renglón '+(n+1)+': el descuento va de 0 a 100%.'),{campo:'items',fila:n,col:'dto'});
    return {desc,cant,precio:r2(precio),dto}; }); }
function guardarPresupuesto(d,id){
  const p0=id?IDX.pre[id]:null; if(p0&&p0.estado!=='Borrador') throw new Error('Solo se puede editar un presupuesto en borrador. Creá una nueva versión.');
  if(!IDX.cli[d.clienteId]) throw bad('clienteId','Elegí el cliente del presupuesto.'); if(IDX.cli[d.clienteId].activo===false) throw bad('clienteId','El cliente está dado de baja.');
  const op=d.oppId?IDX.opp[d.oppId]:null; if(d.oppId&&!op) throw bad('oppId','La oportunidad ya no existe.'); if(op&&op.clienteId!==d.clienteId) throw bad('oppId','La oportunidad no pertenece a este cliente.');
  if(!validaFecha(d.fecha)) throw bad('fecha','Ingresá la fecha del presupuesto.'); if(!validaFecha(d.vence)) throw bad('vence','Ingresá la fecha de vencimiento.'); if(d.vence<d.fecha) throw bad('vence','El vencimiento no puede ser anterior a la fecha del presupuesto.');
  const descG=d.descG===''||d.descG==null?0:num(d.descG); if(descG==null||descG<0||descG>100) throw bad('descG','El descuento general va de 0 a 100%.');
  const iva=num(d.iva); if(iva==null||![0,10.5,21,27].includes(iva)) throw bad('iva','Elegí una alícuota de IVA.'); const items=normItems(d.items);
  if(d.contactoId&&(!IDX.con[d.contactoId]||IDX.con[d.contactoId].clienteId!==d.clienteId)) throw bad('contactoId','El contacto no pertenece al cliente.');
  let p=p0, nuevo=!p; if(nuevo){ p={id:sig('P'),numero:(S.presupuestos.reduce((m,x)=>Math.max(m,x.numero),0))+1,estado:'Borrador',version:1,versiones:[],creado:hoy(),creadoPor:yo()?yo().id:null}; S.presupuestos.push(p); }
  Object.assign(p,{clienteId:d.clienteId,oppId:op?op.id:'',contactoId:d.contactoId||'',fecha:d.fecha,vence:d.vence,items,descG,iva,condiciones:String(d.condiciones||'').trim(),notas:String(d.notas||'').trim()});
  indexar(); log('pre_alta',nuevo?'Se creó el presupuesto '+preNum(p)+' por '+money(totalPre(p))+'.':'Se modificó el borrador de '+preNum(p)+' (v'+p.version+'): total '+money(totalPre(p))+'.',{clienteId:p.clienteId,oppId:p.oppId,preId:p.id}); guardar(); return p; }
function enviarPre(id,x){ x=x||{}; const p=IDX.pre[id]; if(!p||p.estado!=='Borrador') throw new Error('Solo se puede enviar un borrador.'); if(p.vence<hoy()) throw new Error('El presupuesto ya está vencido ('+fechaTxt(p.vence)+'). Editá la fecha de vencimiento antes de enviarlo.');
  p.estado='Enviado'; p.enviado=hoy(); p.canal=clean(x.canal)||'Manual'; const op=p.oppId?IDX.opp[p.oppId]:null;
  log('pre_estado',preNum(p)+' (v'+p.version+') enviado al cliente por '+p.canal.toLowerCase()+'.',{clienteId:p.clienteId,oppId:p.oppId,preId:p.id});
  if(op&&op.estado==='abierta'){ const idx=etapasAbiertas().findIndex(e=>e.id===op.etapaId), tgt=IDX.eta[S.config.etapaPropuesta]; if(tgt&&tgt.tipo==='abierta'&&idx>=0&&idx<etapasAbiertas().findIndex(e=>e.id===tgt.id)) moverOpp(op.id,tgt.id,{nota:'(al enviar '+preNum(p)+')'}); }
  guardar(); return p; }
function responderPre(id,x){ const p=IDX.pre[id]; if(!p||!['Enviado'].includes(p.estado)) throw new Error('Solo se puede registrar la respuesta de un presupuesto enviado.');
  if(!['Aprobado','Rechazado'].includes(x.resultado)) throw bad('resultado','Elegí si el cliente aprobó o rechazó.'); const fecha=x.fecha||hoy(); if(!validaFecha(fecha)) throw bad('fecha','Ingresá la fecha de la respuesta.');
  if(fecha>hoy()) throw bad('fecha','La fecha no puede ser futura.'); if(fecha<p.enviado) throw bad('fecha','La respuesta no puede ser anterior al envío ('+fechaTxt(p.enviado)+').');
  if(x.resultado==='Rechazado'&&!clean(x.motivo)) throw bad('motivo','Contá por qué lo rechazó el cliente.');
  p.estado=x.resultado; p.respuesta=fecha; p.motivoRechazo=x.resultado==='Rechazado'?clean(x.motivo):''; const op=p.oppId?IDX.opp[p.oppId]:null, t=totalPre(p);
  log('pre_estado',preNum(p)+' (v'+p.version+') '+(x.resultado==='Aprobado'?'aprobado':'rechazado')+' por el cliente.'+(p.motivoRechazo?' Motivo: '+p.motivoRechazo+'.':''),{clienteId:p.clienteId,oppId:p.oppId,preId:p.id},fecha);
  if(x.resultado==='Aprobado'&&op&&op.estado==='abierta'&&x.actualizarImporte&&r2(op.importe)!==t){ log('opp_importe','El importe pasó de '+money(op.importe)+' a '+money(t)+' (presupuesto aprobado).',{clienteId:op.clienteId,oppId:op.id}); op.importe=t; }
  guardar(); return p; }
function nuevaVersionPre(id){ const p=IDX.pre[id]; if(!p||p.estado==='Borrador') throw new Error('El presupuesto ya es un borrador editable.'); if(p.estado==='Aprobado') throw new Error('Un presupuesto aprobado no se modifica. Creá uno nuevo si cambian las condiciones.');
  const e=estadoPre(p); p.versiones.push({n:p.version,fecha:p.fecha,vence:p.vence,estado:e,enviado:p.enviado||'',respuesta:p.respuesta||'',motivoRechazo:p.motivoRechazo||'',items:JSON.parse(JSON.stringify(p.items)),descG:p.descG,iva:p.iva,condiciones:p.condiciones,total:totalPre(p),cerrada:hoy()});
  p.version++; p.estado='Borrador'; p.enviado=''; p.respuesta=''; p.motivoRechazo=''; p.fecha=hoy(); p.vence=addDias(hoy(),S.config.diasVencPresup);
  log('pre_version','Se creó la versión '+p.version+' de '+preNum(p)+' a partir de la v'+(p.version-1)+' ('+e.toLowerCase()+').',{clienteId:p.clienteId,oppId:p.oppId,preId:p.id}); guardar(); return p; }
function eliminarPre(id){ const p=IDX.pre[id]; if(!p) return; if(p.estado!=='Borrador'||p.version>1||p.versiones.length) throw new Error('Solo se pueden eliminar borradores que nunca se enviaron.'); S.presupuestos=S.presupuestos.filter(x=>x!==p);
  log('pre_alta','Se eliminó el borrador '+preNum(p)+'.',{clienteId:p.clienteId,oppId:p.oppId}); indexar(); guardar(); }

/* ---------- usuarios, equipos y objetivos ---------- */
function guardarUsuario(d,id){ exigir('usuarios'); d.nombre=clean(d.nombre); if(!d.nombre) throw bad('nombre','Completá el nombre.'); const email=clean(d.email).toLowerCase();
  if(!EMAIL.test(email)) throw bad('email','El correo no es válido.'); if(S.usuarios.some(u=>u.id!==id&&u.email===email)) throw bad('email','Ya hay un usuario con ese correo.');
  if(!ROLES[d.rol]) throw bad('rol','Elegí un rol.'); const ob=d.objetivoMensual===''||d.objetivoMensual==null?0:num(d.objetivoMensual); if(ob==null||ob<0) throw bad('objetivoMensual','El objetivo no es válido.');
  let u=id?IDX.usr[id]:null; if(u&&u.rol==='admin'&&d.rol!=='admin'&&S.usuarios.filter(x=>x.rol==='admin'&&x.activo).length<2) throw bad('rol','Tiene que quedar al menos un administrador activo.');
  if(!u){ u={id:sig('U'),activo:true,color:COL_USR[S.usuarios.length%7]}; S.usuarios.push(u); }
  Object.assign(u,{nombre:d.nombre,email,rol:d.rol,equipoId:d.equipoId||'',objetivoMensual:ob,telefono:clean(d.telefono)}); indexar(); guardar(); return u; }
function setUsuarioActivo(id,activo,reasignarA){ exigir('usuarios'); const u=IDX.usr[id]; if(!activo){ if(u.rol==='admin'&&S.usuarios.filter(x=>x.rol==='admin'&&x.activo&&x.id!==id).length<1) throw new Error('Tiene que quedar al menos un administrador activo.');
    if(yo()&&yo().id===id) throw new Error('No podés desactivar tu propio usuario.'); const ab=S.oportunidades.filter(o=>o.responsableId===id&&o.estado==='abierta'&&o.activo!==false), pe=S.actividades.filter(a=>a.responsableId===id&&a.estado==='pendiente');
    if((ab.length||pe.length)&&!reasignarA) throw new Error('Tiene '+ab.length+' oportunidades abiertas y '+pe.length+' actividades pendientes. Elegí a quién reasignarlas.');
    if(reasignarA){ const t=IDX.usr[reasignarA]; if(!t||!t.activo||t.id===id) throw new Error('El vendedor de destino no es válido.'); ab.forEach(o=>{ log('opp_resp','Responsable: de '+u.nombre+' a '+t.nombre+' (baja del vendedor).',{clienteId:o.clienteId,oppId:o.id}); o.responsableId=t.id; }); pe.forEach(a=>a.responsableId=t.id); S.clientes.forEach(c=>{ if(c.responsableId===id) c.responsableId=t.id; }); }
    u.activo=false; } else u.activo=true; guardar(); }
function guardarEquipo(d,id){ exigir('usuarios'); d.nombre=clean(d.nombre); if(!d.nombre) throw bad('nombre','Completá el nombre del equipo.'); if(S.equipos.some(e=>e.id!==id&&norm(e.nombre)===norm(d.nombre))) throw bad('nombre','Ya existe un equipo con ese nombre.');
  let e=id?IDX.eq[id]:null; if(!e){ e={id:sig('Q')}; S.equipos.push(e); } e.nombre=d.nombre; e.liderId=d.liderId||''; indexar(); guardar(); return e; }
function borrarEquipo(id){ exigir('usuarios'); S.usuarios.forEach(u=>{ if(u.equipoId===id) u.equipoId=''; }); S.equipos=S.equipos.filter(e=>e.id!==id); indexar(); guardar(); }
function objetivoDe(uid,mes){ const o=S.objetivos.find(x=>x.usuarioId===uid&&x.mes===mes); if(o) return o.monto; const u=IDX.usr[uid]; return u?u.objetivoMensual||0:0; }
function fijarObjetivo(uid,mes,monto){ exigir('objetivos'); const v=num(monto); if(v==null||v<0) throw bad('monto','El objetivo no es válido.'); if(!/^\d{4}-\d{2}$/.test(mes)) throw bad('mes','Elegí el mes.');
  const o=S.objetivos.find(x=>x.usuarioId===uid&&x.mes===mes); if(o) o.monto=v; else S.objetivos.push({usuarioId:uid,mes,monto:v}); guardar(); }

/* ---------- archivos adjuntos (el contenido va aparte para no engordar el estado) ---------- */
const MAX_ARCHIVO=600*1024;
function guardarArchivo(meta,dataUrl){ if(meta.size>MAX_ARCHIVO) throw new Error('El archivo supera los '+Math.round(MAX_ARCHIVO/1024)+' KB. Adjuntá uno más liviano o guardá un enlace en una nota.');
  const id=sig('F'); try{ localStorage.setItem(LS_FILE+id,dataUrl); }catch(e){ throw new Error('No hay espacio en el navegador para guardar el archivo. Exportá un respaldo y liberá espacio.'); }
  const f={id,nombre:meta.name,tipo:meta.type||'',tam:meta.size,fecha:hoy(),usuarioId:yo()?yo().id:null,clienteId:meta.clienteId||'',oppId:meta.oppId||''}; S.archivos.push(f);
  log('archivo','Se adjuntó «'+f.nombre+'».',{clienteId:f.clienteId,oppId:f.oppId}); guardar(); return f; }
function borrarArchivo(id){ const f=S.archivos.find(x=>x.id===id); if(!f) return; if(!puede('borrar')&&!(yo()&&f.usuarioId===yo().id)) throw new Error('Solo podés borrar tus propios archivos.'); try{ localStorage.removeItem(LS_FILE+id); }catch(e){} S.archivos=S.archivos.filter(x=>x!==f); log('archivo','Se quitó el archivo «'+f.nombre+'».',{clienteId:f.clienteId,oppId:f.oppId}); guardar(); }
const datosArchivo=id=>{ try{ return localStorage.getItem(LS_FILE+id); }catch(e){ return null; } };
function usoAlmacenamiento(){ let n=0; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k&&k.startsWith('trato_crm')) n+=k.length+(localStorage.getItem(k)||'').length; } }catch(e){} return n*2; }

/* ---------- respaldo ---------- */
function respaldo(){ const o=JSON.parse(JSON.stringify(S)); delete o._ok; o.adjuntos={}; S.archivos.forEach(f=>{ const d=datosArchivo(f.id); if(d) o.adjuntos[f.id]=d; }); return o; }
function chequearIntegridad(o){ const p=[]; const ids=k=>new Set(o[k].map(x=>x.id)); const cli=ids('clientes'),usr=ids('usuarios'),eta=new Set(o.config.etapas.map(e=>e.id)),opp=ids('oportunidades');
  if(!o.usuarios.length) p.push('no tiene usuarios'); if(!o.usuarios.some(u=>u.rol==='admin'&&u.activo)) p.push('no tiene un administrador activo');
  if(!eta.size||!o.config.etapas.some(e=>e.tipo==='ganada')||!o.config.etapas.some(e=>e.tipo==='perdida')||!o.config.etapas.some(e=>e.tipo==='abierta')) p.push('las etapas del embudo no son válidas');
  o.oportunidades.forEach(x=>{ if(!cli.has(x.clienteId)) p.push('la oportunidad '+x.id+' apunta a un cliente inexistente'); if(!eta.has(x.etapaId)) p.push('la oportunidad '+x.id+' tiene una etapa inexistente'); if(!usr.has(x.responsableId)) p.push('la oportunidad '+x.id+' tiene un responsable inexistente'); });
  o.actividades.forEach(x=>{ if(!cli.has(x.clienteId)) p.push('la actividad '+x.id+' apunta a un cliente inexistente'); });
  o.presupuestos.forEach(x=>{ if(!cli.has(x.clienteId)) p.push('el presupuesto '+x.id+' apunta a un cliente inexistente'); if(x.oppId&&!opp.has(x.oppId)) p.push('el presupuesto '+x.id+' apunta a una oportunidad inexistente'); });
  o.contactos.forEach(x=>{ if(!cli.has(x.clienteId)) p.push('el contacto '+x.id+' apunta a un cliente inexistente'); }); return p; }
function restaurar(o){ if(!o||o.v!==1||!o.config||!Array.isArray(o.clientes)||!Array.isArray(o.config.etapas)) throw new Error('El archivo no es un respaldo de Trato CRM.');
  const adj=o.adjuntos||{}; delete o.adjuntos; const n=preparar(o); const pr=chequearIntegridad(n); if(pr.length) throw new Error('El respaldo tiene datos inconsistentes: '+pr.slice(0,3).join('; ')+'.');
  try{ Object.keys(localStorage).filter(k=>k.startsWith(LS_FILE)).forEach(k=>localStorage.removeItem(k)); for(const id in adj) localStorage.setItem(LS_FILE+id,adj[id]); }catch(e){ throw new Error('No hay espacio en el navegador para restaurar los adjuntos.'); }
  S=n; indexar(); if(!yo()) entrarComo(S.usuarios.find(u=>u.activo&&u.rol==='admin').id); guardar(); escribir(); }
