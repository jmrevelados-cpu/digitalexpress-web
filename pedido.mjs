
import { SEDES, cotizar, errorFotos } from './pedido-reglas.mjs';

const form = document.querySelector('#pedido-form');
const total = form.querySelector('output');
const estado = document.querySelector('#pedido-estado');
const contacto = document.querySelector('#pedido-contacto');
const verificar = document.querySelector('#verificar-pago');
const pagar = form.querySelector('[type="submit"]');
const moneda = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const id = new URL(location.href).searchParams.get('pedido');
const referencia = /^[0-9a-f-]{36}$/.test(id ?? '') ? id : '';
let disponible = false;
let enviando = false;

function actualizar() {
  const fotos = [...form.elements.fotos.files];
  const error = errorFotos(fotos);
  total.textContent = fotos.length
    ? error || moneda.format(cotizar(fotos.length).total / 100)
    : 'Selecciona tus fotos para ver el total.';
  pagar.disabled = !disponible || Boolean(error) || enviando;
  const mensaje = 'Hola, Digital Express. Quiero consultar por impresiones de 10 × 15 cm.'
    + (referencia ? ' Mi referencia de prueba es ' + referencia + '.' : '');
  contacto.href = 'https://wa.me/' + SEDES[form.elements.sede.value] + '?text=' + encodeURIComponent(mensaje);
}

async function consultar(url, opciones) {
  const respuesta = await fetch(url, opciones);
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.error || 'No se pudo completar la solicitud.');
  return datos;
}

async function revisarPago() {
  verificar.disabled = true;
  estado.textContent = 'Consultando el pago de prueba…';
  try {
    const datos = await consultar('/api/pedido-fotos?pedido=' + encodeURIComponent(referencia));
    const mensajes = {
      aprobado: 'Mercado Pago confirmó el pago de prueba.',
      pendiente: 'El pago de prueba sigue pendiente.',
      fallido: 'El pago de prueba fue rechazado o cancelado.',
      reembolsado: 'El pago de prueba fue reembolsado.',
    };
    form.elements.sede.value = datos.sede;
    contacto.hidden = false;
    actualizar();
    estado.textContent = mensajes[datos.estado] + ' Referencia ' + referencia + '.';
  } catch (error) {
    estado.textContent = error.message;
  } finally {
    verificar.disabled = false;
  }
}

form.addEventListener('change', actualizar);
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (pagar.disabled) return;
  enviando = true;
  actualizar();
  estado.textContent = 'Preparando tus fotos y el pago de prueba…';
  try {
    const datos = await consultar('/api/pedido-fotos', { method: 'POST', body: new FormData(form) });
    location.assign(datos.checkout);
  } catch (error) {
    estado.textContent = error.message;
    enviando = false;
    actualizar();
  }
});
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    enviando = false;
    actualizar();
  }
});
verificar.addEventListener('click', revisarPago);
actualizar();

if (referencia) {
  const panel = document.querySelector('#pedido');
  panel.hidden = false;
  form.hidden = true;
  document.querySelector('#pedido-title').textContent = 'Estado del pago de prueba';
  document.querySelector('#pedido-instrucciones').hidden = true;
  contacto.hidden = true;
  verificar.hidden = false;
  revisarPago();
  panel.scrollIntoView({ block: 'start' });
} else {
  consultar('/api/pedido-fotos').then(datos => {
    disponible = datos.disponible === true;
    actualizar();
    estado.textContent = disponible ? 'Usa únicamente fotos y datos de prueba.'
      : 'Pago de prueba pendiente de habilitación.';
  }).catch(() => {
    estado.textContent = 'Pago de prueba pendiente de habilitación.';
  });
}
