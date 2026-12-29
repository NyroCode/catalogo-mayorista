# catalogo-mayorista

Repo abierto (MIT) de Nyro con las herramientas gratis para quien vende por TikTok LIVE y WhatsApp. Todo vive aquí para actualizarlo en un solo lugar.

| Carpeta | Qué es | Dónde se usa |
|---|---|---|
| `public/` | La tienda virtual gratis, para cualquier negocio: subes tu Excel y el pedido llega escrito a tu WhatsApp. `src/` es su servidor | https://catalogo.devnyro.com |
| `vende-tiktok-live/` | Plugin para ChatGPT y Claude: crea el banner del LIVE y guía para armar la tienda. Ver su [README](vende-tiktok-live/README.md) | Tiendas de plugins de ChatGPT y Claude |
| `.claude-plugin/marketplace.json` | Índice para instalar el plugin directo desde este repo | Claude Code |
| `GUIA.md` | Guía de la tienda para negocios | |

Una herramienta nueva va en su propia carpeta; si es un skill para el asistente, dentro de `vende-tiktok-live/skills/`. Al cambiar el plugin, sube `version` en `vende-tiktok-live/plugin.json` y en `vende-tiktok-live/.claude-plugin/plugin.json`.

## La tienda virtual

Plantilla abierta (MIT) de Nyro para cualquier negocio: ropa, comida, verduras, importadora. Desde el 28-dic-2026 reúne el catálogo mayorista y la guía `devnyro.com/guias/tienda-virtual`, que redirige aquí. Guía: [GUIA.md](GUIA.md).

Hay dos formas de tener una tienda:

| | Subiendo un Excel (la principal) | Con una hoja de Google |
|---|---|---|
| Enlace | `catalogo.devnyro.com/nombre` | `catalogo.devnyro.com/?h=<id de hoja>` |
| Dónde viven los productos | Un Durable Object por tienda, con su base y sus fotos | La hoja de la persona |
| Cambiar precio o stock | Enlace privado `/editar#nombre~clave` | En la hoja |
| Cuándo lo ve el cliente | Al momento (WebSocket) | Al volver a leer la hoja, cada 20 s |

Ejemplos: `?h=ejemplo-ropa`, `ejemplo-papas`, `ejemplo-comida` y `ejemplo` (por mayor).

| Archivo | Qué hace |
|---|---|
| `src/worker.js` | API, fotos, avisos en vivo y la página de cada tienda con su nombre y foto al compartir |
| `public/js/comun.js` | Reglas: precio, stock, WhatsApp, productos. Las usan la página y el servidor |
| `public/js/excel.js` | Lee .xlsx, .xls y .csv en el navegador, sin librerías |
| `public/js/asistente.js` | Reconoce las columnas y pregunta lo que no entiende. Sin IA |
| `public/js/hoja.js` | Lee la hoja de Google (el Excel completo; si falla, pestaña por pestaña) |
| `public/js/tienda.js`, `crear.js`, `panel.js`, `editor.js` | Lo que ve el comprador, la portada, el panel privado y sus formularios |

- **Nunca inventar.** Un precio o stock que no se entiende no se muestra: se avisa a la tienda. Un título de costo o compra nunca se publica.
- **Compatibilidad:** no quitar `?h=`, `precio_unidad` ni `stock_cajas`; hay hojas copiadas que los usan. Columnas: [columnas.md](vende-tiktok-live/skills/catalogo-mayorista/references/columnas.md).
- Hoja para copiar: https://docs.google.com/spreadsheets/d/1vmp2FvFYIMS6Md_IZG40S7KYdVyCIkSUuRAk2kl3rR8 (pestañas `Productos`, `Tienda`, `Cómo usar`), compartida como lector.
- **Privacidad:** se guardan solo productos, fotos y datos de la tienda. El pedido y los datos del comprador van directo a WhatsApp. De la clave privada se guarda solo su huella.
- **Límites:** 1000 productos, 300 fotos de 200 KB, 30 tiendas al día por conexión y 400 en total. Un pedido no baja el stock: lo baja la tienda.
- **Si alguien pierde su enlace privado** o hay que retirar una tienda: panel de Cloudflare → Durable Objects → `Tienda` → Data Studio con el nombre de la tienda. Tabla `kv`: `clave` es el SHA-256 de la clave entre comillas; añadir `borrada` con cualquier número la cierra. Antes, comprobar que quien escribe usa el WhatsApp de esa tienda.
- Las tiendas llevan `noindex`; la portada se puede indexar.

## Probar

```bash
npm test
```

```bash
npx wrangler dev --port 8791 --var MAX_IP:500
```

```bash
PLAYWRIGHT=/ruta/a/playwright-core node pruebas/recorrido.mjs http://localhost:8791 celular
```

El recorrido también acepta `compu` y la dirección pública. Crea tiendas «zz prueba» y las borra; no envía mensajes.

## Tu propia copia

Sube la carpeta `public/` a cualquier hosting estático (Cloudflare Pages, GitHub Pages). Para que siempre abra tu hoja, pon su id en `HOJA_FIJA` dentro de `js/tienda.js`. Así funciona solo con hoja de Google; para subir Excel hace falta desplegar también el Worker.

## Desplegar la versión de Nyro

`npx wrangler whoami` (cuenta de Nyro) y `npx wrangler deploy`. Además del Custom Domain, la ruta `catalogo.devnyro.com/*` sin Worker por el comodín de Nyro Caja.
