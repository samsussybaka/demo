import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'

await mkdir('public', { recursive: true })
for (const file of ['assets', 'media', 'share.jpg', 'catalog.js', 'shop.js', 'shop.css', '.nojekyll'])
  await cp(file, 'public/' + file, { recursive: true })
const html = await readFile('index.html', 'utf8')
await writeFile('public/index.html', process.argv.includes('--pages') ? html :
  html.replace('<script type="module" src="shop.js"', '<script data-accounts type="module" src="shop.js"'))
