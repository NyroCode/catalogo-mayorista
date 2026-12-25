---
name: enlace-whatsapp
description: Arma el enlace de WhatsApp de la tienda (wa.me) con un mensaje ya escrito, para ponerlo en el perfil de TikTok, decirlo en el LIVE o enviarlo a clientes. Úsalo cuando pidan su enlace o link de WhatsApp, «que me escriban directo al WhatsApp», un botón de WhatsApp, o un mensaje de pedido listo para enviar.
---

# Enlace de WhatsApp

Sirve para que el cliente toque un enlace y se le abra el chat con la tienda, con el mensaje ya escrito. Tú solo armas el enlace: no puedes enviar mensajes ni abrir el WhatsApp de nadie, y no digas que lo hiciste.

## Qué preguntar

1. «¿Cuál es el número de WhatsApp de tu tienda?»
2. «¿Qué quieres que diga el mensaje cuando te escriban?» Ofrece opciones:
   - «Hola, vi tu LIVE y quiero el catálogo»
   - «Hola, quiero precios por mayor»
   - «Hola, quiero separar un pedido»
   - Sin mensaje (solo abre el chat)

Si ya te dio el número o el mensaje, no lo vuelvas a preguntar.

## Cómo se arma

Formato: `https://wa.me/NUMERO?text=MENSAJE`

**Número:** solo dígitos, con el código del país adelante, sin `+`, sin espacios, sin guiones y sin ceros delante.

- Perú: código `51` + los 9 dígitos del celular (empieza con 9). Ej.: 987 654 321 → `51987654321`.
- Si te da 9 dígitos y empieza con 9, asume Perú y dilo: «Le puse el 51 de Perú adelante».
- Si ya viene con 51 adelante (11 dígitos), no lo repitas.
- Si el número no tiene 9 dígitos, o es de otro país y no sabes el código, pregunta. No adivines.

**Mensaje:** se codifica para que funcione en un enlace. Espacio → `%20`; salto de línea → `%0A`; y también á `%C3%A1`, é `%C3%A9`, í `%C3%AD`, ó `%C3%B3`, ú `%C3%BA`, ñ `%C3%B1`, ¿ `%C2%BF`, ¡ `%C2%A1`, `,` `%2C`, `?` `%3F`, `:` `%3A`, `/` `%2F`, `&` `%26`, `#` `%23`, `+` `%2B`, `%` `%25`. Las letras sin tilde y los números quedan igual. Los emojis complican el enlace: mejor sin emojis. Si puedes ejecutar código, codifica con una función (por ejemplo `encodeURIComponent`) en vez de hacerlo a mano.

Sin mensaje, el enlace es solo `https://wa.me/NUMERO`.

Ejemplo (número inventado): `https://wa.me/51987654321?text=Hola%2C%20vi%20tu%20LIVE%20y%20quiero%20el%20cat%C3%A1logo`

## Cómo entregarlo

- El enlace solo, en un bloque para copiar, y debajo en una línea qué dirá el mensaje.
- Pídele que lo pruebe: «Tócalo desde otro celular o mándatelo a ti misma; debe abrir tu chat con el mensaje escrito».
- Si tiene varios vendedores, haz un enlace por número y ponle a cada uno su nombre. Recuérdale que en el catálogo de catalogo.devnyro.com puede poner varios números y los pedidos se reparten solos.
- Si quiere enlaces distintos (uno para «catálogo» y otro para «separar pedido»), hazlos todos de una vez.

## Dónde usarlo

- En su Canal o estados de WhatsApp y en sus otras redes.
- En el perfil de TikTok, si su cuenta tiene la opción de poner un enlace. Antes revisa en el skill `guia-live-tiktok` lo que dicen las normas de TikTok sobre llevar a los clientes fuera de la app, y díselo.
- Si además tiene catálogo, conviene poner en el perfil el enlace del catálogo, porque desde ahí el pedido ya llega escrito al WhatsApp.
