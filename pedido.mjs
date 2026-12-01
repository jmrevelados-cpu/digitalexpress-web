const $ = id => document.getElementById(id);
const controles = $('pedido-form');
const medidasFoto = ["9x12","10x15","13x18","15x15","15x20","15x25","15x30","15x45","20x20","20x25","20x30","20x35","25x25","25x30","25x35","25x38","25x40","25x45","25x50","25x55","25x60","30x30","30x40","30x45","30x50","30x60","40x50","40x60","50x60","50x70","50x80","50x90","60x80","60x90","70x100","80x100","90x100","100x100","100x120"].map(m => m.replace('x', ' × ') + ' cm');
const modelosMarco = ["Blanco esencial","Premium cuadrado","Moldura natural","Moldura marrón","Moldura negra","Moldura dorada"];
const archivosMarco = ["ChatGPT Image 2 jun 2026, 11_40_28.png","ChatGPT Image 5 jun 2026, 10_07_16.png","ChatGPT Image 5 jun 2026, 10_11_28.png","ChatGPT Image 8 may 2026, 13_50_04.png","ChatGPT Image 8 may 2026, 16_18_49.png","ChatGPT Image 8 may 2026, 17_44_10.png","ChatGPT Image 8 may 2026, 18_19_18.png"];
const coloresMarco = ["Blanco","Gris / plateado","Madera natural","Marrón","Negro","Dorado"];
const medidasBase = ['10 × 15 cm','13 × 18 cm','15 × 20 cm','20 × 25 cm'];
const opcionesMarco = [
  { colores: ['Blanco'], medidas: [...medidasBase,'20 × 30 cm','30 × 40 cm'], fichas:[0] },
  { colores: coloresMarco, medidas: [10,15,20,25,30].map(n => n + ' × ' + n + ' cm'), fichas:[1,2] },
  ...coloresMarco.slice(2).map((color,i) => ({colores:[color],medidas:medidasBase,fichas:[i+3]})),
];
const fotosLocales = new Map();
const preciosCuadro = {"9 × 12 cm":20,"10 × 10 cm":20,"10 × 15 cm":25,"10 × 20 cm":28,"13 × 18 cm":30,"15 × 15 cm":33,"15 × 20 cm":35,"20 × 20 cm":37,"20 × 25 cm":40,"20 × 30 cm":45,"20 × 40 cm":47,"25 × 35 cm":65,"30 × 30 cm":55,"30 × 40 cm":80,"30 × 45 cm":85,"40 × 50 cm":110,"40 × 60 cm":140,"50 × 60 cm":180};
function presentarMarco() {
  const selector = $('coleccion-marco');
  const modelo = opcionesMarco[selector.selectedIndex];
  if ($('galeria-marco').dataset.modelo === selector.value) return;
  $('galeria-marco').dataset.modelo = selector.value;
  $('color-marco').replaceChildren(...modelo.colores.map(s => new Option(s,s)));
  $('color-marco').disabled = modelo.colores.length === 1;
  $('medida').replaceChildren(...['Por definir',...modelo.medidas,'Otra medida'].map(s => new Option(s,s)));
  const otras = document.createElement('optgroup');
  otras.label = 'Otras medidas con precio · confirmar disponibilidad';
  for (const medida of Object.keys(preciosCuadro)) {
    if (!modelo.medidas.includes(medida)) otras.append(new Option(medida, medida));
  }
  $('medida').append(otras);
  $('galeria-marco').replaceChildren();
  for (const indice of modelo.fichas) {
    const foto = document.createElement('img');
    foto.alt = 'Ficha de ' + selector.value + (modelo.fichas.length > 1 ? ' · vista ' + (modelo.fichas.indexOf(indice)+1) : '');
    foto.style.cssText = 'width:100%;max-width:520px;height:auto;display:block;margin:12px 0';
    foto.onerror = () => { foto.hidden = true; foto.style.display = 'none'; };
    foto.src = fotosLocales.get(archivosMarco[indice]) || './' + archivosMarco[indice];
    $('galeria-marco').append(foto);
    /* enlace de revisión */
  }
}

const baseFoto = {"10x15":500,"13x18":700,"15x15":600,"15x20":800,"15x25":1200,"15x30":1500,"15x45":2300,"20x20":1300,"20x25":1500,"20x30":1800,"25x25":2300,"25x30":2500,"25x35":2700,"25x38":3000,"25x40":3500,"25x45":4000,"25x50":4500,"25x55":5000,"25x60":5500,"30x30":3000,"30x40":3500,"30x45":3700,"30x50":4000,"30x60":5000,"40x50":5000,"40x60":6000,"50x60":7000,"50x70":8500,"50x80":9600,"50x90":10800,"60x80":11600,"60x90":13000,"70x100":17000,"80x100":19200,"90x100":21600,"100x100":24000,"100x120":29000};
const tramosFoto = {"5x7":[[1,1,500],[2,5,400],[6,10,350],[11,20,300],[21,30,250],[31,50,200],[51,100,150],[101,150,130],[151,200,120],[201,250,110],[251,500,100],[501,750,95],[751,1000,90],[1000,null,85]],"10x15":[[1,1,500],[2,5,400],[6,10,350],[11,20,300],[21,30,250],[31,50,200],[51,100,150],[101,150,130],[151,200,120],[201,250,110],[251,500,100],[501,750,95],[751,1000,90],[1000,null,85]],"13x18":[[4,10,550],[11,20,450],[21,30,350],[31,50,250],[51,null,200]],"15x20":[[4,10,700],[11,20,600],[21,30,500],[31,null,400]],"20x25":[[4,10,1300],[11,30,1200],[31,100,1100],[101,null,1000]],"20x30":[[11,30,1500],[31,100,1400],[101,null,1300]]};
function importeFoto(medida, cantidad) {
  const clave = medida.replace(/ cm$/, '').replace(' × ', 'x');
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 99999) return null;
  const filas = (tramosFoto[clave] || []).filter(([min,max]) => cantidad >= min && (max === null || cantidad <= max));
  if (filas.length === 1) return filas[0][2];
  return cantidad === 1 ? baseFoto[clave] ?? null : null;
}
const soles = centimos => 'S/ ' + (centimos / 100).toFixed(2);
const conBrillo = new Set(['9 × 12 cm', '10 × 15 cm', '13 × 18 cm']);
let categoria = '';

function actualizar() {
  const ayuda = categoria === 'Ayuda';
  const foto = categoria === 'Impresión de fotos';
  const sede = $('sede').selectedOptions[0].text;
  if (categoria === 'Cuadros de madera') presentarMarco();
  const medida = $('medida').value;
  $('medida-libre').hidden = ayuda || medida !== 'Otra medida';
  const combinado = categoria === 'Cuadros de madera' && $('tipo-combo').value === 'combo';
  $('personalizar').hidden = !combinado;
  const personalizado = combinado && $('ajustar-fotos').checked;
  $('datos-combo').hidden = !personalizado;
  $('cantidad-combo').disabled = !personalizado;
  $('personalizar').querySelector('p').hidden = personalizado;
  const marco = categoria === 'Cuadros de madera';
  $('etiqueta-medida').textContent = marco ? 'Tamaño del marco' : foto ? 'Tamaño de la foto' : 'Tamaño del producto';
  $('etiqueta-cantidad').textContent = marco ? 'Cantidad de marcos' : foto ? 'Cantidad de fotos' : 'Cantidad';
  if (marco) $('color-label').hidden = $('color-marco').options.length === 1;
  $('acabado-label').hidden = !(foto || combinado);
  const medidaMarco = medida === 'Otra medida' ? $('especial').value.trim().replace(/^(\d+)\s*[x×]\s*(\d+)\s*(?:cm)?$/i,'$1 × $2 cm') : medida;
  const medidaFoto = personalizado ? ($('medida-combo').value || medidaMarco) : medidaMarco;
  if (foto || combinado) {
    const consultable = !medidaFoto || medidaFoto === 'Por definir';
    const opciones = consultable ? ['Por definir'] : conBrillo.has(medidaFoto) ? ['Mate', 'Brillo'] : ['Mate'];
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
    if (categoria === 'Cuadros de madera') partes.push('Modelo: ' + $('coleccion-marco').value, 'Color del marco: ' + $('color-marco').value);
    if (categoria === 'Cuadros de madera') {
      const clave = medida === 'Otra medida' ? $('especial').value.trim().match(/^(\d+)\s*[x×]\s*(\d+)\s*(?:cm)?$/i) : null;
      const medidaPrecio = clave ? clave[1] + ' × ' + clave[2] + ' cm' : medida;
      const precio = preciosCuadro[medidaPrecio];
      if (precio) {
        partes.push('Precio por marco: S/ ' + precio.toFixed(2));
        if (Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= 99999) partes.push('Subtotal de marcos: S/ ' + (cantidad * precio).toFixed(2));
        if (!opcionesMarco[$('coleccion-marco').selectedIndex].medidas.includes(medidaPrecio)) partes.push('Disponibilidad de esta medida: confirmar con la sede.');
      } else {
        partes.push('Precio del marco: cotizar por WhatsApp.');
      }
      if (combinado) {
        const copias = !personalizado || $('cantidad-combo').value === '' ? cantidad : Number($('cantidad-combo').value);
        const unitario = importeFoto(medidaFoto, copias);
        partes.push('Impresión: ' + copias + ' foto(s) · ' + (medidaFoto || 'Por definir') + ' · ' + $('acabado').value);
        if (unitario !== null) partes.push('Precio por foto: ' + soles(unitario), 'Subtotal de fotos: ' + soles(unitario * copias));
        else partes.push('Precio de impresión: confirmar por WhatsApp.');
        if (precio && unitario !== null && Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= 99999) partes.push('Total de marcos + fotos: ' + soles(precio * 100 * cantidad + unitario * copias));
        else partes.push('Total combinado: pendiente de cotización.');
      }
    }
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
    $('modelos-marco').hidden = !marco;
    delete $('galeria-marco').dataset.modelo;
    $('modelo').parentElement.hidden = foto || marco;
    const medidas = foto ? medidasFoto : [];
    const opciones = ['Por definir', ...medidas, 'Otra medida'];
    $('medida').replaceChildren(...opciones.map(texto => new Option(texto, texto)));
  }
  $('chat').hidden = true;
  $('pedido').hidden = false;
  actualizar();
  $('titulo').focus({preventScroll:true});
  $('pedido').scrollIntoView({behavior:'smooth'});
}
$('medida-combo').append(...medidasFoto.map(texto => new Option(texto,texto)));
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