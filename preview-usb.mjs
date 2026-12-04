import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const files = {'/':'index.html','/app.mjs':'app.mjs','/usb.mjs':'usb.mjs','/usb-driver.mjs':'usb-driver.mjs','/engine.mjs':'engine.mjs','/demo.mjs':'demo.mjs','/guide.mjs':'guide.mjs','/style.css':'style.css'}
createServer(async (req,res) => {
 const file = files[req.url]
 if (!Object.hasOwn(files,req.url)) {res.writeHead(404).end();return}
 try {
  const bytes = await readFile(new URL('dist/'+file,import.meta.url))
  const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.css') ? 'text/css' : 'text/javascript'
  res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'}).end(bytes)
 } catch {
  res.writeHead(500).end('Run node build-site.mjs first.')
 }
}).listen(8786,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8786/ in Chrome or Edge.'))
