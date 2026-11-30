
import { SEDES, MAX_TOTAL, cotizar, errorFotos } from '../../pedido-reglas.mjs';

const MAX_REQUEST = MAX_TOTAL + 128_000;
const MP = 'https://api.mercadopago.com/v1/orders';
const ORDEN_ID = /^ORDTST[A-Z0-9]{12,50}$/;
const REFERENCIA = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];

function json(datos, status = 200) {
  return Response.json(datos, { status, headers: { 'Cache-Control': 'no-store' } });
}

function habilitado(request, env) {
  const origin = new URL(request.url).origin;
  return origin.startsWith('https://') && origin === env.PEDIDOS_PREVIEW_ORIGIN
    && Boolean(env.MP_TEST_ACCESS_TOKEN) && Boolean(env.PEDIDOS_FOTOS);
}

async function imagenValida(foto) {
  const bytes = new Uint8Array(await foto.slice(0, 8).arrayBuffer());
  if (/\.png$/i.test(foto.name)) {
    return foto.size >= 24 && PNG.every((byte, index) => bytes[index] === byte);
  }
  return foto.size >= 8 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
}

async function leerFormulario(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const partes = [];
  let longitud = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    longitud += value.byteLength;
    if (longitud > MAX_REQUEST) {
      await reader.cancel();
      return null;
    }
    partes.push(value);
  }
  const tipo = request.headers.get('content-type');
  return new Response(new Blob(partes), { headers: { 'Content-Type': tipo } }).formData();
}

async function mercadopago(env, ruta = '', opciones = {}) {
  const respuesta = await fetch(MP + ruta, {
    ...opciones,
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
    headers: {
      Accept: 'application/json',
      Authorization: 'Bearer ' + env.MP_TEST_ACCESS_TOKEN,
      ...opciones.headers,
    },
  });
  if (!respuesta.ok) throw new Error('Mercado Pago respondió con ' + respuesta.status);
  return respuesta.json();
}

function coincide(orden, pedido) {
  return orden.external_reference === pedido.referencia && orden.currency === 'PEN'
    && Number(orden.total_amount) === pedido.total / 100;
}

export async function onRequestPost({ request, env }) {
  if (!habilitado(request, env)) return json({ error: 'Pago de prueba sin habilitar.' }, 503);
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return json({ error: 'Solicitud no permitida.' }, 403);

  const tipo = request.headers.get('content-type') ?? '';
  if (!tipo.startsWith('multipart/form-data;')) return json({ error: 'Formulario incorrecto.' }, 415);
  if (Number(request.headers.get('content-length')) > MAX_REQUEST) {
    return json({ error: 'El pedido supera el límite de archivos.' }, 413);
  }

  let form;
  try {
    form = await leerFormulario(request);
  } catch {
    return json({ error: 'No se pudo leer el formulario.' }, 400);
  }
  if (!form) return json({ error: 'El pedido supera el límite de archivos.' }, 413);
  const fotos = form.getAll('fotos');
  const error = errorFotos(fotos);
  if (error) return json({ error }, 400);
  const sede = form.get('sede');
  const acabado = form.get('acabado');
  const email = String(form.get('email') ?? '').trim();
  if (typeof sede !== 'string' || !Object.hasOwn(SEDES, sede)
      || !['mate', 'brillo'].includes(acabado)
      || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Revisa la sede, el acabado y el correo.' }, 400);
  }
  if (!(await Promise.all(fotos.map(imagenValida))).every(Boolean)) {
    return json({ error: 'Una o más fotos no son archivos JPG o PNG válidos.' }, 400);
  }

  const referencia = crypto.randomUUID();
  const { unitario, total } = cotizar(fotos.length);
  const carpeta = 'pruebas/' + referencia + '/';
  const archivos = fotos.map((foto, i) => 'foto-' + (i + 1) + (/\.png$/i.test(foto.name) ? '.png' : '.jpg'));
  const retorno = origin + '/catalogo-preview.html?pedido=' + referencia + '#pedido';
  const pedido = { referencia, sede, acabado, archivos, total, correo: email, fecha: new Date().toISOString() };

  try {
    const subidas = await Promise.allSettled(fotos.map((foto, i) => env.PEDIDOS_FOTOS.put(
      carpeta + archivos[i], foto, {
        httpMetadata: { contentType: archivos[i].endsWith('.png') ? 'image/png' : 'image/jpeg' },
      },
    )));
    if (subidas.some(subida => subida.status === 'rejected' || !subida.value)) {
      throw new Error('Almacenamiento incompleto');
    }
    const orden = await mercadopago(env, '', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Idempotency-Key': referencia },
      body: JSON.stringify({
        type: 'online', processing_mode: 'manual',
        total_amount: (total / 100).toFixed(2),
        external_reference: referencia,
        payer: { email },
        items: [{ title: 'Impresión 10 x 15 cm (' + acabado + ')', unit_price: (unitario / 100).toFixed(2), quantity: fotos.length }],
        config: { online: { success_url: retorno, pending_url: retorno, failure_url: retorno, auto_return: 'all' } },
      }),
    });
    const checkout = new URL(orden.checkout_url);
    if (!ORDEN_ID.test(orden.id) || !coincide(orden, pedido)
        || checkout.origin !== 'https://www.mercadopago.com.pe' || !checkout.pathname.startsWith('/checkout/')
        || checkout.searchParams.get('order_id') !== orden.id) {
      throw new Error('Checkout de prueba inválido');
    }
    await env.PEDIDOS_FOTOS.put(carpeta + 'pedido.json', JSON.stringify({ ...pedido, orden: orden.id }));
    return json({ checkout: checkout.href }, 201);
  } catch {
    await env.PEDIDOS_FOTOS.delete(archivos.map(archivo => carpeta + archivo)).catch(() => {});
    return json({ error: 'No pudimos iniciar el pago de prueba. Intenta nuevamente.' }, 502);
  }
}

export async function onRequestGet({ request, env }) {
  const referencia = new URL(request.url).searchParams.get('pedido');
  const disponible = Boolean(habilitado(request, env));
  if (referencia === null) return json({ disponible });
  if (!disponible) return json({ error: 'Pago de prueba sin habilitar.' }, 503);
  if (!REFERENCIA.test(referencia)) return json({ error: 'Referencia inválida.' }, 400);
  try {
    const archivo = await env.PEDIDOS_FOTOS.get('pruebas/' + referencia + '/pedido.json');
    if (!archivo) return json({ error: 'No encontramos el pedido de prueba.' }, 404);
    const pedido = await archivo.json();
    if (!ORDEN_ID.test(pedido.orden)) throw new Error('Orden inválida');
    const orden = await mercadopago(env, '/' + pedido.orden);
    if (orden.id !== pedido.orden || !coincide(orden, pedido)) throw new Error('Orden no coincide');
    let estado = 'pendiente';
    if (orden.status === 'processed' && orden.status_detail === 'accredited'
        && Number(orden.total_paid_amount) === pedido.total / 100) estado = 'aprobado';
    if (['failed', 'canceled'].includes(orden.status)) estado = 'fallido';
    if (orden.status === 'refunded' || orden.status_detail === 'partially_refunded') estado = 'reembolsado';
    return json({ estado, sede: pedido.sede });
  } catch {
    return json({ error: 'No pudimos verificar el pago de prueba. Intenta nuevamente.' }, 502);
  }
}
