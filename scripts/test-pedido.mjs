
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cotizar } from '../pedido-reglas.mjs';
import { onRequestGet, onRequestPost } from '../functions/api/pedido-fotos.js';

const origin = 'https://piloto.example.com';
const endpoint = origin + '/api/pedido-fotos';
const objects = new Map();
const env = {
  PEDIDOS_PREVIEW_ORIGIN: origin,
  MP_TEST_ACCESS_TOKEN: 'prueba-ficticia',
  PEDIDOS_FOTOS: {
    async put(key, value) { objects.set(key, value); return { key }; },
    async get(key) { return objects.has(key) ? { json: async () => JSON.parse(objects.get(key)) } : null; },
    async delete(keys) { keys.forEach(key => objects.delete(key)); },
  },
};
const orderId = 'ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9';
let order;
let fail = false;
globalThis.fetch = async (url, options) => {
  assert.equal(options.headers.Authorization, 'Bearer prueba-ficticia');
  if (fail) return Response.json({}, { status: 500 });
  if (options.method === 'POST') {
    assert.equal(url, 'https://api.mercadopago.com/v1/orders');
    const submitted = JSON.parse(options.body);
    assert.equal(options.headers['X-Idempotency-Key'], submitted.external_reference);
    assert.equal(submitted.total_amount, '60.00');
    assert.equal(submitted.items[0].unit_price, '3.00');
    assert.equal(submitted.items[0].quantity, 20);
    assert.match(submitted.config.online.success_url, /^https:\/\/piloto\.example\.com\/catalogo-preview\.html\?pedido=/);
    order = { ...submitted, id: orderId, currency: 'PEN',
      checkout_url: 'https://www.mercadopago.com.pe/checkout/v1/redirect?order_id=' + orderId };
  } else {
    assert.equal(url, 'https://api.mercadopago.com/v1/orders/' + orderId);
  }
  return Response.json(order);
};

function post({ corrupt = false, source = origin } = {}) {
  const form = new FormData();
  const bytes = Uint8Array.from(corrupt ? [0] : [255, 216, 255, 224, 0, 0, 255, 217]);
  for (let n = 0; n < 20; n++) form.append('fotos', new File([bytes], 'foto.jpg', { type: 'image/jpeg' }));
  form.set('sede', 'monte-grande');
  form.set('acabado', 'mate');
  form.set('email', 'comprador@example.com');
  form.set('total', '0.01');
  return onRequestPost({ request: new Request(endpoint, { method: 'POST', headers: { origin: source }, body: form }), env });
}

function get(query = '', bindings = env) {
  return onRequestGet({ request: new Request(endpoint + query), env: bindings });
}

for (const [cantidad, total] of [[1, 500], [2, 800], [5, 2000], [6, 2100], [10, 3500], [11, 3300], [20, 6000]]) {
  assert.equal(cotizar(cantidad).total, total);
}
assert.equal(cotizar(21), null);
assert.deepEqual(await (await get('', {})).json(), { disponible: false });
assert.equal((await post({ source: 'https://otro.example.com' })).status, 403);
assert.equal((await post({ corrupt: true })).status, 400);
assert.equal(objects.size, 0);

const creado = await post();
assert.equal(creado.status, 201);
assert.equal((await creado.json()).checkout, order.checkout_url);
assert.equal(objects.size, 21);
const id = order.external_reference;
const query = '?pedido=' + id + '&status=approved';
assert.deepEqual(await (await get(query)).json(), { estado: 'pendiente', sede: 'monte-grande' });
Object.assign(order, { status: 'processed', status_detail: 'accredited', total_paid_amount: '59.00' });
assert.equal((await (await get(query)).json()).estado, 'pendiente');
order.total_paid_amount = '60.00';
assert.equal((await (await get(query)).json()).estado, 'aprobado');
order.status_detail = 'partially_refunded';
assert.equal((await (await get(query)).json()).estado, 'reembolsado');
order.status = 'failed';
order.status_detail = 'processing_error';
assert.equal((await (await get(query)).json()).estado, 'fallido');
order.external_reference = 'otra';
assert.equal((await get(query)).status, 502);
fail = true;
assert.equal((await post()).status, 502);
assert.equal(objects.size, 21);

const html = await readFile(new URL('../dist/catalogo-preview.html', import.meta.url), 'utf8');
assert.match(html, /id="pedido-form"/);
assert.match(html, /data-suggest="Impresión de fotos"/);
assert.match(html, /src="\.\/pedido\.mjs"/);
for (const path of ['pedido.mjs', 'pedido-reglas.mjs', 'pedido.css']) {
  assert.ok((await readFile(new URL('../dist/' + path, import.meta.url))).length);
}
console.log('Piloto: tarifario, subida privada, errores y verificación de pagos comprobados con servicios simulados.');
