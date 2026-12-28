# catalogo-mayorista

Repo abierto (MIT) de Nyro con las herramientas gratis para quien vende por TikTok LIVE y WhatsApp. Todo vive aquí para actualizarlo en un solo lugar.

| Carpeta | Qué es | Dónde se usa |
|---|---|---|
| `public/` | La tienda virtual gratis, para cualquier negocio: lee una hoja de Google y manda el pedido escrito al WhatsApp | https://catalogo.devnyro.com |
| `vende-tiktok-live/` | Plugin para ChatGPT y Claude: crea el banner del LIVE y guía para armar la tienda. Ver su [README](vende-tiktok-live/README.md) | Tiendas de plugins de ChatGPT y Claude |
| `.claude-plugin/marketplace.json` | Índice para instalar el plugin directo desde este repo | Claude Code |
| `GUIA.md` | Guía de la tienda para negocios | |

Una herramienta nueva va en su propia carpeta; si es un skill para el asistente, dentro de `vende-tiktok-live/skills/`. Al cambiar el plugin, sube `version` en `vende-tiktok-live/plugin.json` y en `vende-tiktok-live/.claude-plugin/plugin.json`.

## La tienda virtual

Plantilla abierta (MIT) de Nyro para cualquier negocio: ropa, comida, verduras, importadora. Desde el 28-dic-2026 reúne el catálogo mayorista y la guía `devnyro.com/guias/tienda-virtual`, que redirige aquí. Guía: [GUIA.md](GUIA.md).

- Versión alojada: https://catalogo.devnyro.com. Sin `?h=` muestra la portada para crear la tienda; `?h=<id de hoja>` muestra la tienda de esa hoja. Ejemplos: `?h=ejemplo-ropa`, `ejemplo-papas`, `ejemplo-comida` y `ejemplo` (por mayor).
- Hoja para copiar: https://docs.google.com/spreadsheets/d/1vmp2FvFYIMS6Md_IZG40S7KYdVyCIkSUuRAk2kl3rR8 (pestañas `Productos`, `Tienda`, `Cómo usar`). Debe estar compartida como «Cualquier persona con el enlace: lector».
- Un solo archivo: `public/index.html`. Sin servidor ni base de datos. Lee la hoja con `gviz/tq?tqx=out:csv&headers=1&sheet=Productos`.
- Columnas: [columnas.md](vende-tiktok-live/skills/catalogo-mayorista/references/columnas.md). **Compatibilidad:** las hojas ya copiadas usan `precio_unidad` y `stock_cajas`; no quitar esos nombres ni el enlace `?h=`.
- Si algún producto se vende por caja, media caja o docena, la página se titula «Catálogo mayorista»; si no, «Elija y pida».
- Los pedidos se reparten al azar entre los números de `whatsapp`. Las fotos de Drive se convierten a miniatura.
- Las tiendas llevan `noindex`; la portada se puede indexar.

## Tu propia copia

Sube la carpeta `public/` a cualquier hosting estático (Cloudflare Pages, GitHub Pages). Para que siempre abra tu hoja, pon su id en `HOJA_FIJA` dentro de `index.html`.

## Desplegar la versión de Nyro

`npx wrangler whoami` (cuenta de Nyro) y `npx wrangler deploy`. Además del Custom Domain, la ruta `catalogo.devnyro.com/*` sin Worker por el comodín de Nyro Caja.
