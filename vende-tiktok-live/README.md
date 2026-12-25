# Vende por TikTok Live

Plugin gratis de Nyro para ChatGPT y Claude, pensado para importadoras, mayoristas y cualquiera que vende por TikTok LIVE. No hay que saber de prompts: escribes lo que quieres y el asistente te va preguntando.

## Qué hace

- **Crea mi banner.** Te pregunta qué vendes, dos colores y cuatro frases cortas, y te entrega un banner con fondo transparente para poner encima de tu LIVE. Después te explica cómo colocarlo en TikTok (Efectos → Green Screen Sticker).
- **Quiero mi catálogo.** Te guía para armar tu catálogo mayorista en <https://catalogo.devnyro.com>: una hoja de Google con tus productos, precio por unidad, caja, media caja o docena, stock del día y pedidos que llegan escritos a tu WhatsApp. Si le pegas tu lista de productos, te la devuelve ordenada para copiarla en la hoja.

## Cómo se usa

Instala el plugin y escribe, por ejemplo:

- «Crea mi banner para mi LIVE de ropa de niños»
- «Quiero mi catálogo mayorista»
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

## Datos

El plugin solo tiene instrucciones: no se conecta a ningún servicio y no envía nada a Nyro. El catálogo lee una hoja de Google que es tuya.

Licencia MIT. Hecho por [Nyro](https://devnyro.com).
