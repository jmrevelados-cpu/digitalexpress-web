import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await copyFile('index.html', 'dist/index.html');
await copyFile('catalogo-preview.html', 'dist/catalogo-preview.html');
for (const nombre of ['pedido.css', 'pedido.mjs', 'pedido-reglas.mjs']) {
  await copyFile(nombre, 'dist/' + nombre);
}
console.log('Cloudflare Pages: dist/ preparado');
