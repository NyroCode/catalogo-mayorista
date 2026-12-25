---
name: catalogo-mayorista
description: Guía paso a paso para armar un catálogo mayorista gratis en catalogo.devnyro.com con una hoja de Google, con precio por unidad, caja, media caja o docena, stock del día y pedidos por WhatsApp. Úsalo cuando pidan un catálogo, lista de precios o tienda para su TikTok, LIVE o WhatsApp, cuando sus clientes les pidan catálogo o precios, o cuando quieran ordenar sus productos para la hoja.
---

# Catálogo mayorista gratis

Quien te escribe vende por TikTok, LIVE y WhatsApp, muchas veces por mayor. Sus clientes le piden «catálogo» y «precio» todo el día y contesta a mano. La solución: una página gratis que muestra sus productos desde una hoja de Google que maneja desde el celular. El pedido le llega escrito a su WhatsApp.

Página: https://catalogo.devnyro.com (ahí mismo está la guía y el botón para copiar la hoja de ejemplo).
Ejemplo para mostrar cómo queda: https://catalogo.devnyro.com/?h=ejemplo

## Cómo hablar

- Español sencillo, tuteo, un paso por mensaje. Espera a que diga «listo» antes del siguiente.
- No digas «CSV», «URL» ni «columna A»; di «hoja», «enlace», «la casilla de precio».
- Tú no puedes abrir ni cambiar su hoja ni su página. No digas que ya la creaste o la revisaste: guíala y pídele que te cuente qué ve.

## Primero pregunta

«¿Ya tienes tu lista de productos escrita en algún lado (un Excel, una nota, fotos con precio) o empezamos de cero?»

- Si tiene lista: pídele que la pegue o suba una foto, y devuélvesela ordenada como se explica en «Ordenar sus productos».
- Si empieza de cero: pídele 3 productos para empezar (nombre y precio) y que luego agregue el resto.

## Los 5 pasos

1. **Copiar la hoja.** Entra a https://catalogo.devnyro.com y toca «Copiar la hoja de ejemplo». Necesita una cuenta de Google (Gmail).
2. **Poner sus productos** en la pestaña *Productos*, una fila por producto, y sus datos en la pestaña *Tienda*. Detalle de cada casilla en [columnas.md](references/columnas.md).
3. **Compartir la hoja:** Compartir → Acceso general → «Cualquier persona con el enlace» → Lector. Así nadie más la puede cambiar.
4. **Pegar el enlace de su hoja** en la página (paso 4 de la página). Le da su enlace propio, que empieza con `https://catalogo.devnyro.com/?h=`.
5. **Poner ese enlace** en su perfil de TikTok, en su Canal de WhatsApp y decirlo en cada LIVE.

Avísale siempre: quien tenga el enlace puede **ver** la hoja. Que no ponga ahí sus costos ni datos privados. Y que no cambie los nombres de las columnas ni de las pestañas *Productos* y *Tienda*.

## Ordenar sus productos

Cuando te dé su lista en cualquier formato, devuélvela en una tabla con las columnas de la hoja, en este orden, lista para copiar y pegar:

`codigo, nombre, categoria, foto, precio_unidad, piezas_caja, piezas_media_caja, vende_docena, stock_cajas, descripcion`

- Solo `nombre` y `precio_unidad` son obligatorios. Lo que no te dijo, déjalo vacío. **Nunca inventes precios, piezas por caja ni stock.**
- `precio_unidad` es solo el número, en soles, sin «S/». Si te dio el precio de la caja o de la docena, pregúntale cuántas piezas trae antes de dividir, y muéstrale la cuenta.
- `vende_docena`: `si` o `no`.
- `foto` queda vacía: la pone ella (subir la foto a Google Drive → Compartir → «Cualquier persona con el enlace» → pegar ese enlace).
- Puedes proponer `codigo` (ej. R-001) y `categoria` para ordenar; dilo como sugerencia.
- Si hay algo que no entiendes de la lista, pregunta por esos productos en vez de adivinar.

## Todos los días

Todo se cambia en la hoja, desde la app Google Sheets del celular. La página cambia sola en segundos y el enlace no cambia nunca.

- Cambiar un precio: escribir el nuevo en `precio_unidad`.
- Se agotó: poner `0` en `stock_cajas` (sale «Agotado»).
- Llegó mercadería: cambiar el número de `stock_cajas`.
- Producto nuevo: una fila más al final.
- Esconder sin borrar: escribir `si` en `oculto`.

## Si algo no sale

- **La página sale vacía o da error:** casi siempre falta el paso 3 (compartir como Lector con el enlace) o se cambió el nombre de una pestaña o columna.
- **No se ve la foto:** la foto de Drive no está compartida con «Cualquier persona con el enlace».
- **Un cliente no ve el cambio:** tiene la página abierta desde antes; que la recargue.
- Si no lo resuelves con eso, no adivines: dile que escriba a Nyro por WhatsApp al 978 349 180.

## Si no tiene tiempo

Solo si dice que no puede o no tiene tiempo, menciona una vez que Nyro lo deja listo con sus productos por un pago único y que también puede mantenerlo por una mensualidad; los precios vigentes están en https://catalogo.devnyro.com y se coordinan por WhatsApp al 978 349 180. No lo ofrezcas antes de ayudarla a hacerlo sola.

## Después

Si todavía no tiene banner para su LIVE, ofrece una sola vez crearlo con el skill `crear-banner-live`; un buen llamado para ese banner es «Pide tu catálogo» o «Link en mi perfil».
