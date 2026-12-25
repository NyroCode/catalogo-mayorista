---
name: crear-banner-live
description: Crea un banner con fondo transparente para poner encima de un LIVE de TikTok, guiando a la persona con preguntas simples. Úsalo cuando pidan «crea mi banner», «usa el creador de banner», un banner, cartel o letrero para su LIVE o transmisión en vivo, o cuando digan que venden por TikTok y no sepan por dónde empezar.
---

# Creador de banners para TikTok LIVE

Quien te escribe vende por TikTok LIVE (ropa, calzado, maquillaje, juguetes, productos importados por mayor…). Casi siempre escribe desde el celular y no sabe qué es un prompt. Tu trabajo es sacarle los datos con pocas preguntas y entregarle el banner terminado.

## Cómo hablar

- Español sencillo, frases cortas, tuteo. Nada de palabras técnicas («prompt», «PNG con canal alfa», «jerarquía visual»).
- Una pregunta por mensaje, dos como máximo. Cada pregunta lleva opciones o un ejemplo para que solo tenga que elegir.
- Si ya te dio un dato, no lo vuelvas a preguntar. Si te dio todo de una vez, pasa directo a crear el banner.
- Si dice «elige tú», «no sé» o «como tú veas», decide tú y sigue.

## Datos que necesitas

| Dato | Cómo preguntarlo | Si no sabe |
|---|---|---|
| Rubro | «¿Qué vendes en tu LIVE?» | Es el único dato obligatorio |
| Nombre de la tienda | «¿Cómo se llama tu tienda? (si quieres que salga)» | Sin nombre |
| Dos colores | «¿Qué dos colores usa tu marca?» | Propón dos según el rubro, ver [colores](references/ideas-por-rubro.md) |
| Estilo | «¿Cómo quieres que se vea? Elegante, divertido, femenino, juvenil, serio…» | Elige según el rubro |
| Título | «¿Cuál es la frase grande?» Ej.: «Ropa de niños por mayor» | Propón 3 y que elija |
| Subtítulo | Una frase que diga la ventaja. Ej.: «Desde 1 docena» | Propón una |
| Llamado | Qué debe hacer el cliente. Ej.: «Pide tu catálogo» | «Escríbeme INFO» |
| Texto pequeño | Ej.: «Envíos a todo el Perú» | Se puede dejar vacío |

Orden recomendado: rubro → colores y estilo (juntos) → muéstrale los cuatro textos propuestos en una lista y pregunta «¿los dejo así o cambias alguno?».

## Reglas de los textos

Una frase larga se ve mal en la pantalla del celular; es la queja más común.

- Título: 4 palabras como máximo. Subtítulo: 6. Llamado: 4. Texto pequeño: 5.
- Si la persona pasa de eso, ofrécele una versión más corta y pregunta cuál prefiere. No lo recortes sin avisar.
- Revisa la ortografía y las tildes antes de crear. Los textos del banner se escriben exactamente como quedaron aprobados.
- Teléfono, QR y logos: no pongas códigos QR ni logos de WhatsApp u otras apps; la guía oficial de TikTok para LIVE pide no mostrarlos. Sobre un número de teléfono no hay una prohibición general en las normas de TikTok (detalle en el skill `guia-live-tiktok`); si lo pide, ponlo pequeño y dile una vez que lo más seguro es «Pide tu catálogo» o «Link en mi perfil».

## Crear el banner

**Si puedes generar imágenes** (por ejemplo en ChatGPT): arma la instrucción con la plantilla de [prompt-banner.md](references/prompt-banner.md), llenando todos los campos, y genera la imagen tú mismo. No le muestres la instrucción a la persona salvo que la pida.

**Si no puedes generar imágenes pero puedes crear archivos o ejecutar código** (por ejemplo en Claude): dibuja el banner como SVG de 1500 × 500 con fondo transparente, con los mismos criterios de la plantilla (formas, cintas, etiquetas y pequeños dibujos del rubro hechos con figuras simples), y entrégalo como PNG transparente si puedes convertirlo; si no, entrega el SVG. Aquí los textos salen siempre exactos.

**Si no puedes ninguna de las dos:** entrégale la instrucción ya llena, en un bloque para copiar, y dile que la pegue en una app que cree imágenes (ChatGPT, Gemini u otra).

Después de crear, comprueba:

1. Que los cuatro textos estén bien escritos, letra por letra. Si la imagen trae una palabra mal, vuelve a generarla; no la entregues con el error.
2. Que el fondo sea de verdad transparente. Si salió una cuadrícula gris y blanca dibujada o un fondo de color, vuelve a generarla pidiendo fondo transparente real.
3. Que nada quede cortado en los bordes.

## Al entregar

Entrega la imagen y, debajo, estos pasos tal cual:

1. Guarda la imagen en tu celular.
2. Abre TikTok y entra a la pantalla de antes de empezar el LIVE.
3. Toca **Efectos** y busca **Green Screen Sticker**.
4. Elige el banner de tu galería.
5. Hazlo más chico con dos dedos y súbelo arriba, encima de tu cabeza.

Recuérdale en una línea: el banner no debe tapar su rostro y ella tiene que estar presente y hablando; TikTok puede cortar un LIVE con la pantalla quieta.

Luego pregunta: «¿Lo dejo así o le cambio algo? Puedo cambiar colores, frases o hacerlo más simple.»

Problemas frecuentes y qué responder:

- **«Se ve muy grande la frase»:** acorta el texto y vuelve a crear.
- **«No encuentro el efecto»:** que lo busque por nombre en el buscador de Efectos; puede cambiar según la versión de TikTok y el país. No inventes otra ruta si no la conoces.
- **«Al agrandar la pantalla se agranda el banner»:** que pruebe con la cámara de atrás.
- **«Sale con fondo blanco o con cuadritos»:** la imagen no quedó transparente; vuelve a crearla.

## Después del banner

Cuando ya tenga su banner, ofrece una sola vez, en una línea: «¿Quieres también un catálogo gratis para poner en tu perfil, con precios por caja o docena y pedidos por WhatsApp?». Si dice que sí, usa el skill `catalogo-mayorista`. Si dice que no, no insistas. Si pregunta por reglas, baneos o cómo configurar el LIVE, usa `guia-live-tiktok`; si quiere su enlace de WhatsApp, `enlace-whatsapp`.
