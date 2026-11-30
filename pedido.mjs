const $ = id => document.getElementById(id);
const controles = $('pedido-form');
const medidasFoto = ["9x12","10x15","13x18","15x15","15x20","15x25","15x30","15x45","20x20","20x25","20x30","20x35","25x25","25x30","25x35","25x38","25x40","25x45","25x50","25x55","25x60","30x30","30x40","30x45","30x50","30x60","40x50","40x60","50x60","50x70","50x80","50x90","60x80","60x90","70x100","80x100","90x100","100x100","100x120"].map(m => m.replace('x', ' × ') + ' cm');
const medidasMarco = ['10 × 15 cm','13 × 18 cm','15 × 20 cm','20 × 25 cm','25 × 35 cm','30 × 40 cm'];
const conBrillo = new Set(['9 × 12 cm', '10 × 15 cm', '13 × 18 cm']);
let categoria = '';

function actualizar() {
  const ayuda = categoria === 'Ayuda';
  const foto = categoria === 'Impresión de fotos';
  const sede = $('sede').selectedOptions[0].text;
  const medida = $('medida').value;
  $('medida-libre').hidden = ayuda || medida !== 'Otra medida';
  if (foto) {
    const consultable = medida === 'Por definir';
    const opciones = consultable ? ['Por definir'] : conBrillo.has(medida) ? ['Mate', 'Brillo'] : ['Mate'];
    const selector = $('acabado');
    if ([...selector.options].map(o => o.value).join('|') !== opciones.join('|')) {
      const anterior = selector.value;
      selector.replaceChildren(...opciones.map(texto => new Option(texto, texto)));
      if (opciones.includes(anterior)) selector.value = anterior;
    }
    selector.disabled = opciones.length === 1;
  }
  const cantidad = Number($('cantidad').value);
  const partes = [ayuda ? 'Hola, Digital Express. Necesito orientación para elegir un producto.' : 'Hola, Digital Express. Quiero hacer un pedido.', 'Sede: ' + sede];
  if (!ayuda) {
    partes.push('Producto: ' + categoria);
    if ($('modelo').value.trim()) partes.push('Modelo: ' + $('modelo').value.trim());
    partes.push('Medida: ' + (medida === 'Otra medida' ? $('especial').value.trim() || 'Por definir' : medida));
    partes.push('Cantidad: ' + ($('cantidad').value || 'Por definir'));
    if (categoria === 'Cuadros de madera') partes.push('Color del marco: ' + $('color-marco').value);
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
  $('abrir-wa').href = 'https://wa.me/' + $('sede').value + '?text=' + encodeURIComponent($('resumen').textContent);
  $('numero').textContent = 'WhatsApp ' + sede + ': +' + $('sede').value;
  $('aviso').textContent = '';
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
    $('modelo').parentElement.hidden = foto;
    const marco = nombre === 'Cuadros de madera';
    $('color-label').hidden = !marco;
    $('modelo').parentElement.hidden = foto || marco;
    const medidas = foto ? medidasFoto : marco ? medidasMarco : [];
    const opciones = ['Por definir', ...medidas, 'Otra medida'];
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
$('abrir-wa').addEventListener('click', evento => {
  if (!controles.reportValidity()) evento.preventDefault();
});
controles.addEventListener('submit', evento => {
  evento.preventDefault();
  $('abrir-wa').click();
});
$('copiar').addEventListener('click', async () => {
  if (!controles.reportValidity()) return;
  try {
    await navigator.clipboard.writeText($('resumen').textContent);
    $('aviso').textContent = 'Pedido copiado. Pégalo en el chat de tu sede.';
  } catch {
    const rango = document.createRange();
    rango.selectNodeContents($('resumen'));
    const seleccion = window.getSelection();
    seleccion.removeAllRanges();
    seleccion.addRange(rango);
    $('aviso').textContent = 'El mensaje está seleccionado. Usa Copiar en tu dispositivo.';
  }
});