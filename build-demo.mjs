import {readFile,writeFile} from 'node:fs/promises'
const read=name=>readFile(new URL(name,import.meta.url),'utf8')
const [html,css,engine,demo,guide,app]=await Promise.all(['web/index.html','web/style.css','engine.mjs','web/demo.mjs','web/guide.mjs','web/app.mjs'].map(read))
const script=[engine,demo,guide,app].map(s=>s.replace(/^import [^\r\n]*\r?\n/gm,'').replace(/^export /gm,'')).join('\n').replace('const devices=','const demoDevices=')
await writeFile(new URL('Fieldbench-Demo.html',import.meta.url),html.replace('<html lang','<html data-offline="true" lang').replace('<link rel="stylesheet" href="/style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="/app.mjs"></script>',()=>'<script type="module">'+script+'</script>'))

