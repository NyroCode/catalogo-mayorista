# catalogo-mayorista

Repo abierto (MIT) de Nyro con las herramientas gratis para quien vende por TikTok LIVE y WhatsApp. Todo vive aquí para actualizarlo en un solo lugar.

| Carpeta | Qué es | Dónde se usa |
|---|---|---|
| `public/` | El catálogo mayorista: página que lee una hoja de Google y manda el pedido escrito al WhatsApp de la tienda | https://catalogo.devnyro.com |
| `vende-tiktok-live/` | Plugin para ChatGPT y Claude: crea el banner del LIVE y guía para armar el catálogo. Ver su [README](vende-tiktok-live/README.md) | Tiendas de plugins de ChatGPT y Claude |
| `.claude-plugin/marketplace.json` | Índice para instalar el plugin directo desde este repo | Claude Code |
| `GUIA.md` | Guía del catálogo para tiendas | |

Una herramienta nueva va en su propia carpeta; si es un skill para el asistente, dentro de `vende-tiktok-live/skills/`. Al cambiar el plugin, sube `version` en `vende-tiktok-live/plugin.json` y en `vende-tiktok-live/.claude-plugin/plugin.json`.

## El catálogo

Plantilla abierta (MIT) de Nyro: catálogo mayorista para el celular que lee los productos de una hoja de Google y manda el pedido escrito por WhatsApp. Pensada para importadoras que venden por caja, media caja o docena. Guía para tiendas: [GUIA.md](GUIA.md).

- Versión alojada: https://catalogo.devnyro.com. Sin `?h=` muestra la guía; `?h=ejemplo` muestra el ejemplo local; `?h=<id de hoja>` muestra el catálogo de esa hoja.
- Hoja de ejemplo: https://docs.google.com/spreadsheets/d/1tSxYdvaVrNHJZSLuy88AF8l3fThfyhyExP2_HND0RUE (pestañas `Productos`, `Tienda`, `Cómo usar`).
- Un solo archivo: `public/index.html`. Sin servidor ni base de datos. Lee la hoja con `https://docs.google.com/spreadsheets/d/<id>/gviz/tq?tqx=out:csv&headers=1&sheet=Productos`; la hoja debe estar compartida como «Cualquier persona con el enlace: lector».
- Columnas de `Productos`: `codigo, nombre, categoria, foto, precio_unidad, piezas_caja, piezas_media_caja, vende_docena, stock_cajas, descripcion` (`oculto` = si para esconder un producto). `Tienda`: filas `dato, valor` con `nombre, lema, whatsapp, direccion, envios, color, logo`.
- Los pedidos se reparten al azar entre los números de `whatsapp`. Las fotos de Drive se convierten a miniatura (`drive.google.com/thumbnail`).

## Tu propia copia

Sube la carpeta `public/` a cualquier hosting estático (Cloudflare Pages, GitHub Pages). Para que siempre abra tu hoja, pon su id en `HOJA_FIJA` dentro de `index.html`.

## Desplegar la versión de Nyro

`npx wrangler whoami` (cuenta de Nyro) y `npx wrangler deploy`. Además del Custom Domain, la ruta `catalogo.devnyro.com/*` sin Worker por el comodín de Nyro Caja.
