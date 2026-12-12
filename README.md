# Trato CRM

CRM comercial para empresas, comercios y equipos de venta: clientes y contactos, oportunidades, embudo Kanban, actividades y agenda, presupuestos con versiones, equipos y reportes.
Es un proyecto **nuevo e independiente**; tomó como referencia técnica a Gestia (no se tocó ni se copió ninguna pantalla).

## Cómo usarlo
1. Descomprimí la carpeta y abrí `index.html` en el navegador (Chrome, Edge, Firefox o Safari). No hay que instalar nada.
2. La primera vez carga **datos de demostración ficticios** (28 clientes, 75 oportunidades, 84 actividades, 18 presupuestos y 6 usuarios). Se usan los botones «Empezar con mis datos» o *Ajustes → Datos y respaldo* para vaciar todo y arrancar de cero.
3. Para publicarlo en internet alcanza con subir la carpeta a cualquier hosting estático (GitHub Pages, Netlify, etc.). Con https funciona también sin conexión (service worker + manifest).
4. Cambio de usuario (botón abajo a la izquierda) para probar los permisos de cada rol.

## Qué se reutilizó de Gestia y qué se decidió distinto
| Tema | Gestia | Trato CRM |
|---|---|---|
| Stack | HTML + JS puro, sin build | Igual: sin dependencias ni paso de compilación |
| Estado | Un objeto `S` en `localStorage`, versionado | Igual (`trato_crm_v1`), con índices por id, escritura diferida y aviso si el navegador no puede guardar |
| UI | Delegación de eventos `data-act`, modales, toasts, formulario generador | Igual, ampliado con combobox con búsqueda, tablas ordenables/paginadas, gráficos SVG propios |
| Documentación visual | `design.md` | Variables CSS, tema claro/oscuro/automático, tarjetas de tabla en celular |
| Identidad | Verde, caja y ventas | Azul eléctrico `#2563EB` como color base (paleta derivada: marino para el menú, celestes para fondos y estados), orientado a la gestión comercial |
| PWA | sí | sí (offline si se sirve por https) |

## Diseño de pantalla (versión 2)
- **Sin barras de desplazamiento** en computadoras y tablets horizontales: cada pantalla entra completa en la ventana. Las listas, tablas, columnas del embudo y gráficos miden el espacio disponible y **se paginan solos** según el alto de la pantalla (se recalcula al cambiar el tamaño). Las secciones largas (reportes, equipo, ajustes, fichas) se dividen en pestañas. En celulares el contenido se apila y se desliza con el dedo, porque no hay otra forma de mostrarlo.
- **Embudo**: cada etapa tiene su propio color (encabezado sólido, fondo teñido, borde y tarjetas del mismo tono), contador grande, total y probabilidad. El menú lateral se contrae solo en esta pantalla para dar más ancho a las 8 columnas.
- **Botones**: la acción principal de cada pantalla (azul con relieve) y «Marcar ganada» (verde) resaltan; el resto queda sobrio.
- Formularios largos usan 3 columnas o pasos (el presupuesto tiene «Datos / Renglones / Condiciones»).

## Estructura
```
index.html            Entrada
css/styles.css        Sistema de diseño y responsive
js/core.js            Estado, persistencia, permisos y TODAS las reglas de negocio (sin DOM)
js/seed.js            Datos de demostración (fechas relativas a hoy)
js/ui.js              Diálogos, formularios, tablas, gráficos, exportación CSV y .xlsx
js/stats.js           Indicadores (panel, reportes, equipo)
js/views1.js          Panel, clientes y ficha de cliente
js/views2.js          Embudo Kanban, oportunidades y ficha de oportunidad
js/views3.js          Actividades, agenda y presupuestos
js/views4.js          Equipo, reportes y ajustes
js/app.js             Navegación, barra lateral, recordatorios, sincronización entre pestañas
tests/                Pruebas automáticas de punta a punta (Playwright)
```
`core.js` concentra las reglas y no depende de la pantalla: para pasar a un servidor propio alcanza con reemplazar `guardar()/cargar()` y las funciones del dominio por llamadas a una API.

## Decisiones relevantes
- **Persistencia real**: todo se guarda en el navegador (localStorage); los adjuntos se guardan aparte (límite 600 KB c/u). Hay respaldo/restauración en JSON con verificación de integridad, y aviso visible si el navegador deja de guardar. Es persistencia *local*: no se comparte entre dispositivos hasta conectar un backend.
- **Usuarios y permisos**: tres roles (Administrador, Gerente comercial, Vendedor). El vendedor ve y edita solo sus clientes, oportunidades, actividades y presupuestos; no puede reasignar, eliminar ni configurar. Los permisos se validan en `core.js`, no solo se esconden botones. **No hay contraseñas**: el selector de usuario sirve para demostrar roles; en producción se reemplaza por login con backend.
- **Prospecto vs. cliente**: un prospecto es una ficha sin ventas. Pasa a cliente automáticamente al ganar su primera oportunidad (o a mano con «Convertir en cliente»). Si se reabre esa única venta, vuelve a prospecto.
- **Baja lógica**: clientes, contactos, oportunidades y usuarios nunca se borran físicamente. No se puede dar de baja un cliente con oportunidades abiertas ni desactivar un usuario sin reasignar sus pendientes.
- **Duplicados**: CUIT (con dígito verificador válido), correo y nombre en clientes; nombre/correo por empresa en contactos; título por cliente en oportunidades abiertas.
- **Embudo**: etapas configurables (Ajustes). «Ganado» y «Perdido» son etapas de cierre fijas. Cerrar pide fecha y, si se pierde, motivo; los datos y el historial se conservan. Se puede reabrir.
- **Presupuestos**: Borrador → Enviado → Aprobado/Rechazado; «Vencido» se calcula solo cuando un enviado pasa su fecha. Un presupuesto enviado no se edita: se crea una **nueva versión** (la anterior queda en el historial). Al enviarlo, la oportunidad avanza a «Propuesta enviada». Al aprobarlo se puede actualizar el importe de la oportunidad (con IVA incluido) y marcarla como ganada.
- **Envío**: «Correo» y «WhatsApp» abren la aplicación del usuario con el mensaje armado; no se envían correos desde el servidor. El PDF se genera con «Imprimir / PDF» del navegador.
- **Recordatorios**: avisos dentro de la app mientras está abierta (no son notificaciones del sistema).
- **Exportación**: CSV (UTF-8 con BOM y separador `;` para Excel en español) y **.xlsx real** (generado sin librerías) en clientes, oportunidades, presupuestos y reportes (el reporte completo trae una hoja por sección).
- **Cálculos**: conversión = ganadas / (ganadas + perdidas) del período; tiempo de cierre = días de creación a cierre; valor promedio = importe medio de las ganadas; cliente nuevo = su primera venta cae en el período, recurrente = ya había comprado antes.
- **Importes**: se cargan con formato argentino (`1.500.000` o `1500000,50`).

## Límites conocidos
- Sin backend: datos por navegador, sin login real ni sincronización entre dispositivos (sí entre pestañas del mismo navegador).
- localStorage ronda los 5 MB: sobra para miles de registros, pero los adjuntos grandes no entran (se avisa).
- Los recordatorios no llegan si la app está cerrada.

## Pruebas
Con un servidor estático en el puerto 8765 (`python3 -m http.server 8765`): `python3 tests/e2e.py` (circuito comercial completo, validaciones, permisos, persistencia, exportación) y `python3 tests/fit.py` (ninguna pantalla necesita barra de desplazamiento en 4 tamaños de ventana, incluidas todas las pestañas) y `python3 tests/e2e2.py` (listas, filtros, drag & drop, agenda, equipo, ajustes, respaldo, adjuntos, móvil). Requieren `pip install playwright`.
