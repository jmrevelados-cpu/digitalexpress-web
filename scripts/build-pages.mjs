import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await copyFile('index.html', 'dist/index.html');

await mkdir('dist/paspartu', { recursive: true });
for (const i of [7,1,9,5,18,14,3,15,10,4]) {
  await copyFile(`paspartu/p${i}.webp`, `dist/paspartu/p${i}.webp`);
}
