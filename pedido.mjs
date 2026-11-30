const $ = id => document.getElementById(id);
const controles = $('pedido-form');
let categoria = '';

function actualizar() {
  const ayuda = categoria === 'Ayuda';
  const foto = categoria === 'Impresión de fotos';
  const sede = $('sede').selectedOptions[0].text;
  const medida = $('medida').value;
  $('medida-libre').hidden = ayuda || medida !== 'Otra medida';
  const cantidad = Number($('cantidad').value);
  const partes = [ayuda ? 'Hola, Digital Express. Necesito orientación para elegir un producto.' : 'Hola, Digital Express. Quiero hacer un pedido.', 'Sede: ' + sede];
  if (!ayuda) {
    partes.push('Producto: ' + categoria);
    if ($('modelo').value.trim()) partes.push('Modelo: ' + $('modelo').value.trim());
    partes.push('Medida: ' + (medida === 'Otra medida' ? $('especial').value.trim() || 'Por definir' : medida));
    partes.push('Cantidad: ' + ($('cantidad').value || 'Por definir'));
    if (foto) partes.push('Acabado: ' + $('acabado').value);
    partes.push('Entrega: ' + $('entrega').value);
    if (foto && medida === '10 × 15 cm' && Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= 20) {
      const unitario = cantidad === 1 ? 5 : cantidad <= 5 ? 4 : cantidad <= 10 ? 3.5 : 3;
      partes.push('Subtotal de impresión: S/ ' + (unitario * cantidad).toFixed(2));
    }
  }
  if ($('nota').value.trim()) partes.push('Detalles: ' + $('nota').value.trim());
  partes.push(ayuda ? '¿Me ayudan a elegir?' : '¿Me confirman el precio final y cuándo estaría listo?');
  $('resumen').textContent = partes.join('\n');
}

function elegir(nombre) {
  if (nombre !== categoria) {
    controles.reset();
    categoria = nombre;
    const ayuda = nombre === 'Ayuda';
    const foto = nombre === 'Impresión de fotos';
    $('titulo').textContent = ayuda ? 'Habla con nuestro equipo' : nombre;
    $('detalles').hidden = ayuda;
    $('detalles').disabled = ayuda;
    $('entrega-label').hidden = ayuda;
    $('acabado-label').hidden = !foto;
    $('modelo').placeholder = foto ? 'Ej. impresión con borde blanco' : 'Ej. modelo, color o material';
    $('nota-label').textContent = ayuda ? '¿Qué tienes en mente? (opcional)' : 'Detalles adicionales (opcional)';
    const opciones = foto ? ['10 × 15 cm','13 × 18 cm','15 × 20 cm','20 × 25 cm','Otra medida','Por definir'] : ['Por definir','Otra medida'];
    $('medida').replaceChildren(...opciones.map(texto => new Option(texto, texto)));
  }
  $('chat').hidden = true;
  $('pedido').hidden = false;
  actualizar();
  $('titulo').focus({preventScroll:true});
  $('pedido').scrollIntoView({behavior:'smooth'});
}
document.querySelectorAll('[data-cat]').forEach(boton => boton.addEventListener('click', () =>
  elegir(boton.dataset.cat === 'Nuestros trabajos' ? 'Ayuda' : boton.dataset.cat)));
$('chispa').onclick = () => { $('chat').hidden = !$('chat').hidden; };
$('cerrar').onclick = () => { $('chat').hidden = true; };
controles.addEventListener('input', actualizar);
controles.addEventListener('change', actualizar);
controles.addEventListener('submit', evento => {
  evento.preventDefault();
  actualizar();
  location.assign('https://wa.me/' + $('sede').value + '?text=' + encodeURIComponent($('resumen').textContent));
});
