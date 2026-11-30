
export const SEDES = Object.freeze({
  primavera: '51968241599',
  'monte-grande': '51968229804',
  chorrillos: '51962292116',
});
export const MAX_TOTAL = 20_000_000;
// Tramos 10 × 15 del tarifario de impresión del PR #5.
const TRAMOS = [[1, 500], [5, 400], [10, 350], [20, 300]];

export function cotizar(cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) return null;
  const [, unitario] = TRAMOS.find(([max]) => cantidad <= max);
  return { unitario, total: cantidad * unitario };
}

export function errorFotos(fotos) {
  if (!cotizar(fotos.length)) return 'Selecciona entre 1 y 20 fotos.';
  if (fotos.some(foto => !(foto instanceof File) || !/\.(jpe?g|png)$/i.test(foto.name)
    || foto.size < 1 || foto.size > 5_000_000)) {
    return 'Usa fotos JPG o PNG de hasta 5 MB cada una.';
  }
  if (fotos.reduce((sum, foto) => sum + foto.size, 0) > MAX_TOTAL) {
    return 'Las fotos deben sumar como máximo 20 MB.';
  }
  return '';
}
