# Vende por TikTok Live

Plugin gratis de Nyro para ChatGPT y Claude, pensado para importadoras, mayoristas y cualquiera que vende por TikTok LIVE. No hay que saber de prompts: escribes lo que quieres y el asistente te va preguntando.

## Qué hace

- **Crea mi banner.** Te pregunta qué vendes, dos colores y cuatro frases cortas, y te entrega un banner con fondo transparente para poner encima de tu LIVE. Después te explica cómo colocarlo en TikTok (Efectos → Green Screen Sticker).
- **Quiero mi catálogo.** Te guía para armar tu tienda virtual gratis en <https://catalogo.devnyro.com>: subes tu Excel o pegas tu lista, con precio por unidad, kilo, plato o caja, tallas u opciones, stock y pedidos que llegan escritos a tu WhatsApp. Si le pegas tu lista de productos, te la devuelve ordenada para copiarla en la página.
- **Mi enlace de WhatsApp.** Te pide tu número y el mensaje, y arma el enlace `wa.me` para que te escriban directo.
- **Revisa mi LIVE.** Cómo configurarlo, qué productos no se pueden vender, qué hace que lo corten y cómo apelar. Solo repite lo que dicen las páginas oficiales de TikTok (revisadas el 25-dic-2026) y da el enlace de cada una.

No se conecta a TikTok ni al celular: TikTok no ofrece una forma oficial de que una app configure el LIVE de otra persona. No es un producto de TikTok.

## Cómo se usa

Instala el plugin y escribe, por ejemplo:

- «Crea mi banner para mi LIVE de ropa de niños»
- «Quiero mi tienda virtual»
- «Arma mi enlace de WhatsApp»
- «Me cortaron el LIVE, ¿qué hago?»
- «No sé por dónde empezar, pregúntame»

## Instalar desde este repo (Claude Code)

```
/plugin install vende-tiktok-live --marketplace NyroCode/catalogo-mayorista
```

## Qué contiene

| Carpeta | Para qué |
|---|---|
| `plugin.json` | Manifiesto para ChatGPT / Codex |
| `.claude-plugin/plugin.json` | Manifiesto para Claude |
| `skills/crear-banner-live/` | El creador de banners y su prompt |
| `skills/catalogo-mayorista/` | La guía del catálogo y las columnas de la hoja |
| `skills/enlace-whatsapp/` | El armador del enlace de WhatsApp |
| `skills/guia-live-tiktok/` | La guía del LIVE y el resumen de las normas oficiales |

## Datos

El plugin solo tiene instrucciones: no se conecta a ningún servicio y no envía nada a Nyro. La tienda se crea aparte, en catalogo.devnyro.com: ahí se guardan tus productos, tus fotos y los datos de tu tienda.

Licencia MIT. Hecho por [Nyro](https://devnyro.com).
