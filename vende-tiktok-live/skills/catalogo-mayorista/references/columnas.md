# Casillas de la hoja

## Pestaña «Productos» (una fila por producto)

| Columna | Qué va | Ejemplo |
|---|---|---|
| `codigo` | Código corto para ubicar el producto. Opcional | R-014 |
| `nombre` | Nombre del producto. **Obligatorio** | Polo niño algodón estampado |
| `categoria` | Para agrupar en la página. Opcional | Niños |
| `foto` | Enlace de la foto en Google Drive, compartida con «Cualquier persona con el enlace» | |
| `precio_unidad` | Precio de una pieza, solo el número. **Obligatorio** | 8.50 |
| `piezas_caja` | Cuántas piezas trae la caja | 120 |
| `piezas_media_caja` | Cuántas trae la media caja, si la vende | 60 |
| `vende_docena` | `si` o `no` | si |
| `stock_cajas` | Cajas que hay hoy. `0` = agotado. Vacío = no se muestra el stock | 6 |
| `descripcion` | Tallas, colores, material. Opcional | Tallas 4 a 12, colores surtidos |
| `oculto` | `si` para esconder el producto sin borrarlo | |

Los valores de ejemplo son inventados, solo para mostrar el formato.

## Pestaña «Tienda» (dos columnas: dato y valor)

| Dato | Qué va |
|---|---|
| `nombre` | Nombre de la tienda |
| `lema` | Una frase corta |
| `whatsapp` | Uno o varios números separados por coma. Los pedidos se reparten entre ellos |
| `direccion` | Dirección de la tienda o galería |
| `envios` | Cómo envía (agencia, provincia, recojo) |
| `color` | Color de la página |
| `logo` | Enlace del logo en Google Drive |

No se cambian los nombres de las columnas ni de las pestañas.
