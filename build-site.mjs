import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const root = name => new URL(name, import.meta.url)
const siteText = text => text.replace(/\r\n/g, '\n').trimEnd() + '\n'
await mkdir(root('dist/'), {recursive:true})
await build({
 entryPoints: [fileURLToPath(root('web/usb-driver.mjs'))],
 outfile: fileURLToPath(root('dist/usb-driver.mjs')),
 bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'eof'
})
const html = await readFile(root('web/index.html'),'utf8')
await writeFile(root('dist/index.html'), siteText(html
 .replace('<html lang', '<html data-usb="true" lang')
 .replace('Local workstation</div>', 'USB diagnostics</div>')
 .replace('<button id="refresh"', '<button class="primary" id="usb" disabled>Connect Android</button><button id="refresh"')
 .replace('<div id="view">', '<section id="usb-diagnostics" class="panel"><p id="usb-status" role="status"></p><details id="usb-details" hidden><summary>USB connection log</summary><ol id="usb-log"></ol></details><p>If browser USB fails, close this tab and run Fieldbench locally with Android Platform Tools. <a href="https://github.com/tamta-mukesh/Mobile-Diagnosis#start-on-windows">Get the local setup instructions</a>.</p></section><div id="view">')
 .replace('</body>', '<script type="module">import("/usb.mjs").catch(() => { document.getElementById("usb-status").textContent = "The USB driver could not load. Check your internet connection and reload."; });</script></body>')))
for (const name of ['app.mjs','guide.mjs','style.css','usb.mjs']) {
 await writeFile(root('dist/'+name), siteText(await readFile(root('web/'+name), 'utf8')))
}
await copyFile(root('web/demo.mjs'),root('dist/demo.mjs'))
await copyFile(root('engine.mjs'),root('dist/engine.mjs'))


