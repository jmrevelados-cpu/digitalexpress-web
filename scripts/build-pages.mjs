import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await copyFile('index.html', 'dist/index.html');

await mkdir('dist/paspartu', { recursive: true });
for (let i = 1; i <= 18; i++) {
  await copyFile(`paspartu/p${i}.webp`, `dist/paspartu/p${i}.webp`);
}
