/* Trato CRM · Cálculo de indicadores (panel, reportes, equipo). Siempre sobre lo que el usuario actual puede ver. */
'use strict';
function rango(per,desde,hasta){ const h=hoy(), m=h.slice(0,7);
  if(per==='mes') return {desde:m+'-01',hasta:m+'-'+pad(diasMes(m)),txt:mesTxt(m)};
  if(per==='mesant'){ const p=addMeses(h,-1); return {desde:p+'-01',hasta:p+'-'+pad(diasMes(p)),txt:mesTxt(p)}; }
  if(per==='trim'){ const q=Math.floor((+h.slice(5,7)-1)/3)*3, a=h.slice(0,4); const d=a+'-'+pad(q+1)+'-01', fm=a+'-'+pad(q+3); return {desde:d,hasta:fm+'-'+pad(diasMes(fm)),txt:'trimestre actual'}; }
  if(per==='anio') return {desde:h.slice(0,4)+'-01-01',hasta:h.slice(0,4)+'-12-31',txt:'año '+h.slice(0,4)};
  if(per==='6m'){ const d=addMeses(h,-5)+'-01'; return {desde:d,hasta:m+'-'+pad(diasMes(m)),txt:'últimos 6 meses'}; }
  if(per==='12m'){ const d=addMeses(h,-11)+'-01'; return {desde:d,hasta:m+'-'+pad(diasMes(m)),txt:'últimos 12 meses'}; }
  if(per==='custom'&&validaFecha(desde)&&validaFecha(hasta)&&desde<=hasta) return {desde,hasta,txt:fechaTxt(desde)+' al '+fechaTxt(hasta)};
  return {desde:'0000-01-01',hasta:'9999-12-31',txt:'todo el historial'}; }
const PERIODOS=[['mes','Este mes'],['mesant','Mes anterior'],['trim','Este trimestre'],['6m','Últimos 6 meses'],['12m','Últimos 12 meses'],['anio','Este año'],['todo','Todo el historial']];
function mesesEntre(d,h){ const r=[]; let m=d.slice(0,7); const f=h.slice(0,7); let n=0; while(m<=f&&n++<240){ r.push(m); m=addMeses(m+'-01',1); } return r; }
const oppsDe=uid=>opps().filter(o=>!uid||o.responsableId===uid);
const abiertas=l=>l.filter(o=>o.estado==='abierta');
const cerradasEn=(l,estado,d,h)=>l.filter(o=>o.estado===estado&&o.fechaCierre>=d&&o.fechaCierre<=h);
const suma=l=>r2(l.reduce((a,o)=>a+o.importe,0));
const tasa=(g,p)=>g+p?Math.round(g/(g+p)*1000)/10:null;
const pctTxt=v=>v==null?'—':fmt(v,1)+'%';
const prom=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function resumenOpps(l,d,h){ const g=cerradasEn(l,'ganada',d,h), p=cerradasEn(l,'perdida',d,h), a=abiertas(l);
  return {g,p,a,nG:g.length,nP:p.length,nA:a.length,vG:suma(g),vP:suma(p),vA:suma(a),pond:r2(a.reduce((s,o)=>s+o.importe*o.probabilidad/100,0)),conv:tasa(g.length,p.length),
    ticket:g.length?r2(suma(g)/g.length):0,dias:g.length?Math.round(prom(g.map(o=>difDias(o.fechaCierre,o.creado)))):0}; }
function porMes(l,meses){ return meses.map(m=>{ const g=l.filter(o=>o.estado==='ganada'&&o.fechaCierre.slice(0,7)===m), p=l.filter(o=>o.estado==='perdida'&&o.fechaCierre.slice(0,7)===m); return {m,nG:g.length,nP:p.length,vG:suma(g),vP:suma(p),conv:tasa(g.length,p.length)}; }); }
function statsVendedor(uid,d,h){ const l=S.oportunidades.filter(o=>o.activo!==false&&o.responsableId===uid), r=resumenOpps(l,d,h), mes=hoy().slice(0,7);
  const act=S.actividades.filter(a=>a.responsableId===uid), hechas=act.filter(a=>a.estado==='completada'&&a.completada>=d&&a.completada<=h).length, pend=act.filter(a=>a.estado==='pendiente').length, venc=act.filter(a=>estadoAct(a)==='vencida').length;
  const vm=suma(l.filter(o=>o.estado==='ganada'&&o.fechaCierre.slice(0,7)===mes)), obj=objetivoDe(uid,mes);
  return Object.assign(r,{uid,hechas,pend,venc,vMes:vm,obj,cumpl:obj?Math.round(vm/obj*100):null,clientes:S.clientes.filter(c=>c.activo!==false&&c.responsableId===uid).length}); }
function clientesNuevosRecurrentes(l,d,h){ // nuevo: su primera venta ganada cae en el período; recurrente: ya tenía ventas antes y compró de nuevo en el período
  const porCli={}; S.oportunidades.filter(o=>o.activo!==false&&o.estado==='ganada').forEach(o=>(porCli[o.clienteId]=porCli[o.clienteId]||[]).push(o.fechaCierre)); const vis=new Set(l.map(o=>o.id));
  let nuevos=0, rec=0; Object.keys(porCli).forEach(cid=>{ const f=porCli[cid].sort(); const enP=S.oportunidades.filter(o=>o.clienteId===cid&&o.estado==='ganada'&&o.activo!==false&&o.fechaCierre>=d&&o.fechaCierre<=h&&vis.has(o.id)); if(!enP.length) return; if(f[0]>=d) nuevos++; else rec++; });
  return {nuevos,rec}; }
const ultimaInteraccion=cid=>{ let m=''; S.eventos.forEach(e=>{ if(e.clienteId===cid&&['act_hecha','nota','opp_etapa','opp_ganada','opp_perdida','pre_estado'].includes(e.tipo)&&e.fecha>m) m=e.fecha; }); return m; };
function alertas(){ const h=hoy(), L=[]; const o=abiertas(opps()); 
  const venc=acts().filter(a=>estadoAct(a)==='vencida'); if(venc.length) L.push({k:'act',n:venc.length,t:venc.length+' actividad'+(venc.length>1?'es vencidas':' vencida'),ir:'actividades',f:'vencidas'});
  const sinSeg=o.filter(x=>{ const s=proxSeguimiento(x); return !s||s<h; }); if(sinSeg.length) L.push({k:'seg',n:sinSeg.length,t:sinSeg.length+' oportunidad'+(sinSeg.length>1?'es sin seguimiento programado o con seguimiento vencido':' sin seguimiento programado o con seguimiento vencido'),ir:'oportunidades',f:'sinseg'});
  const pv=pres().filter(p=>p.estado==='Enviado'&&p.vence>=h&&difDias(p.vence,h)<=3); if(pv.length) L.push({k:'pre',n:pv.length,t:pv.length+' presupuesto'+(pv.length>1?'s enviados vencen':' enviado vence')+' en 3 días o menos',ir:'presupuestos',f:'porvencer'});
  const cierre=o.filter(x=>x.fechaCierreEst&&x.fechaCierreEst<h); if(cierre.length) L.push({k:'cie',n:cierre.length,t:cierre.length+' oportunidad'+(cierre.length>1?'es pasaron':' pasó')+' su fecha de cierre estimado',ir:'oportunidades',f:'cierrevenc'}); return L; }
const contadores=()=>memo('cnt',()=>{ const a=alertas(); return {actividades:acts().filter(x=>estadoAct(x)==='vencida').length,oportunidades:0,presupuestos:pres().filter(p=>p.estado==='Enviado'&&p.vence>=hoy()&&difDias(p.vence,hoy())<=3).length,_a:a.length}; });
