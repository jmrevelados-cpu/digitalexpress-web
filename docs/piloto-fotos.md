
# Pedido piloto de impresiones 10 × 15

La entrada se encuentra en `/catalogo-preview.html`, al elegir Impresión de fotos o al pedirle a Chispa que imprima fotos. La cantidad corresponde al número de imágenes, una copia por imagen. El piloto admite de 1 a 20 copias en mate o brillo, con recojo en Primavera, Monte Grande o Chorrillos. El total se calcula en el navegador y se recalcula en el servidor según los tramos del PR #5. Ejemplo: 20 fotos por S/60.00. Las demás colecciones conservan sus consultas por WhatsApp.

## Prueba de integración en Cloudflare Pages

1. Usa el build `npm run build` desde la raíz y publica `dist` con Pages Functions desde la misma raíz, en un entorno de prueba. Confirma que `/api/pedido-fotos` devuelva JSON.
2. Crea un bucket R2 dedicado a pruebas, con acceso público desactivado. Agrega el binding `PEDIDOS_FOTOS` en Preview y configura una regla de ciclo de vida para eliminar el prefijo `pruebas/` después de 7 días.
3. Configura `PEDIDOS_PREVIEW_ORIGIN` con el origen HTTPS exacto de la vista previa, sin barra final, y guarda el Access Token de prueba de Checkout Pro Orders de una cuenta peruana como secreto `MP_TEST_ACCESS_TOKEN`. Usa una cuenta de comprador de prueba y archivos ficticios. Restringe la vista previa al personal de pruebas mediante Cloudflare Access antes de habilitar la ruta. El backend solo permite continuar con un identificador `ORDTST` devuelto por Mercado Pago.
4. Prueba pagos aprobados y rechazados. Al volver, la web verifica referencia, moneda, importe y acreditación consultando Mercado Pago desde el servidor. En R2, cada pedido de prueba tiene su carpeta privada con las fotos y un manifiesto que incluye la sede y la orden de Mercado Pago. El piloto no envía órdenes a producción.

[Crear una orden de prueba](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-orders/create-order) · [Estado de orden](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-orders/payment-management/status/order-status) · [Bindings de Cloudflare Pages](https://developers.cloudflare.com/pages/functions/bindings/)

Antes de habilitar ventas quedan por validar la cuenta de cobro, el retiro por sede y las condiciones de compra y privacidad. La operación comercial requiere notificaciones de pago autenticadas, acceso de producción para el equipo, control de abuso y reglas para el tratamiento y la eliminación de fotos reales.
