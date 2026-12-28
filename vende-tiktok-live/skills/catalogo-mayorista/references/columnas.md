# Casillas de la hoja

## Pestaña «Productos» (una fila por producto)

| Columna | Qué va | Ejemplo |
|---|---|---|
| `nombre` | Nombre del producto. **Obligatorio** | Polo de algodón |
| `precio` | Precio de una unidad, solo el número. **Obligatorio** | 25 |
| `se_vende_por` | Kilo, plato, par, saco. Vacío = por unidad | kg |
| `opciones` | Tallas, colores o sabores separados por coma. El cliente elige uno | S, M, L |
| `foto` | Enlace de la foto en Google Drive, compartida con «Cualquier persona con el enlace», o un emoji | |
| `categoria` | Para agrupar en la página. Opcional | Polos |
| `stock` | Cuánto hay hoy. `0` = agotado. Vacío = no se muestra. Si vende por caja, son cajas | 18 |
| `descripcion` | Un detalle corto. Opcional | Algodón suave |
| `oculto` | `si` para esconder el producto sin borrarlo | |
| `codigo` | Código corto. Opcional | R-014 |
| `piezas_caja` | Solo por mayor: cuántas piezas trae la caja | 48 |
| `piezas_media_caja` | Solo por mayor: cuántas trae la media caja | 24 |
| `vende_docena` | Solo por mayor: `si` o `no` | si |

Los valores de ejemplo son inventados. Las hojas anteriores usan `precio_unidad` y `stock_cajas`: siguen funcionando igual y no hay que cambiarlas.

## Pestaña «Tienda» (dos columnas: dato y valor)

| Dato | Qué va |
|---|---|
| `nombre` | Nombre del negocio |
| `lema` | Una frase corta |
| `whatsapp` | Uno o varios números separados por coma. Los pedidos se reparten entre ellos |
| `direccion` | Dirección |
| `envios` | La frase que sale debajo del título |
| `entregas` | Las que use: `delivery`, `agencia` (provincia), `recojo` |
| `pago` | Cómo le pagan: Yape, Plin, efectivo |
| `color` | Color de la página |
| `logo` | Enlace del logo en Google Drive |
| `titulo` | Título grande de la página. Opcional |

No se cambian los nombres de las columnas ni de las pestañas.
