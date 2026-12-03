import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
const root = name => new URL(name, import.meta.url)
await mkdir(root('dist/'), {recursive:true})
const html = await readFile(root('web/index.html'),'utf8')
await writeFile(root('dist/index.html'), html
 .replace('<html lang', '<html data-usb="true" lang')
 .replace('Local workstation</div>', 'USB diagnostics</div>')
 .replace('<button id="refresh"', '<button class="primary" id="usb" disabled>Connect Android</button><button id="refresh"')
 .replace('</body>', '<script type="module">import("/usb.mjs").catch(() => { document.getElementById("status").textContent = "The USB driver could not load. Check your internet connection and reload."; });</script></body>'))
for (const name of ['app.mjs','demo.mjs','guide.mjs','style.css','usb.mjs']) await copyFile(root('web/'+name),root('dist/'+name))
await copyFile(root('engine.mjs'),root('dist/engine.mjs'))


