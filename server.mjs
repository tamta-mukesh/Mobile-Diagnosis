import http from 'node:http'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {randomBytes,createHmac} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {analyze,fields,probes,cpuTicks} from './engine.mjs'
const run=promisify(execFile)
export const execAdb=async args=>(await run(process.env.ADB_PATH||'adb',['-H','127.0.0.1','-P',process.env.ADB_SERVER_PORT||'5037',...args],{windowsHide:true,timeout:7000,maxBuffer:2*1024*1024})).stdout.replace(/\r/g,'')
export function parseDevices(output,key) {
  return output.split('\n').flatMap(line=>{
    const m=/^(\S+)\s+(device|offline|unauthorized|recovery|bootloader|sideload|no permissions)\b(.*)/.exec(line)
    if(!m)return []
    return [{serial:m[1],id:createHmac('sha256',key).update(m[1]).digest('hex').slice(0,20),state:m[2],model:m[3].match(/model:(\S+)/)?.[1].replaceAll('_',' ')||'Android device'}]
  })
}
const files={'/':'index.html','/app.mjs':'app.mjs','/style.css':'style.css','/demo.mjs':'demo.mjs','/guide.mjs':'guide.mjs','/engine.mjs':'../engine.mjs'}
export function createService(adb=execAdb) {
  const token=randomBytes(32).toString('hex')
  const inventory=async()=>parseDevices(await adb(['devices','-l']),token)
  const busy=new Set()
  const server=http.createServer(async(req,res)=>{
    const origin='http://127.0.0.1:'+server.address().port
    const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
    if(req.headers.host!==new URL(origin).host||(req.headers.origin&&req.headers.origin!==origin))return send(403,{error:'Untrusted origin'})
    if(req.method!=='GET')return send(405,{error:'Read-only endpoint'})
    const path=req.url
    try {
      if(Object.hasOwn(files,path)){
        const body=await readFile(new URL('web/'+files[path],import.meta.url))
        res.writeHead(200,{'Content-Type':path==='/'?'text/html; charset=utf-8':path.endsWith('css')?'text/css':'text/javascript'});return res.end(body)
      }
      if(req.headers.authorization!=='Bearer '+token)return send(401,{error:'Open the session link from the launcher.'})
      if(path==='/api/devices')return send(200,{devices:(await inventory()).map(({serial,...d})=>d)})
      const m=/^\/api\/([a-f0-9]{20})\/(inspect|monitor|inventory)$/.exec(path)
      if(!m)return send(404,{error:'Unknown endpoint'})
      const d=(await inventory()).find(x=>x.id===m[1])
      if(d?.state!=='device')return send(409,{error:'Device disconnected or awaiting authorization.'})
      if(busy.has(d.id))return send(429,{error:'Another reading is in progress.'})
      busy.add(d.id)
      try{
        let raw={},errors={}
        const names=m[2]==='inventory'?['apps','systemApps','features']:m[2]==='monitor'?['battery','memory','cpu']:['properties','battery','memory','storage','display','density','uptime','kernel','selinux']
        for(const name of names){
          try{
            let value=await adb(['-s',d.serial,'shell',...probes[name]])
            if(name==='battery')value=value.split('\n').filter(l=>/^\s*(?:level|scale|temperature|voltage|status|technology|(?:AC|USB|Wireless|Dock) powered):/.test(l)).join('\n')
            if(name==='properties')value=value.split('\n').filter(l=>Object.values(fields).includes(/^\[([^\]]+)\]/.exec(l)?.[1])).join('\n')
            raw[name]=value.trim()
          }catch{errors[name]='Read failed, restricted or timed out.'}
        }
        if(Object.keys(errors).length===names.length)return send(503,{error:'No probe succeeded. Check authorization and reconnect.'})
        return send(200,{...analyze(raw),raw,errors,cpu:cpuTicks(raw.cpu),time:new Date().toISOString()})
      }finally{busy.delete(d.id)}
    }catch(e){return send(503,{error:e.code==='ENOENT'?'ADB is missing. Install Android SDK Platform Tools or set ADB_PATH.':'ADB is unavailable. Run adb devices -l locally and check the server port.'})}
  })
  return {server,token}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {server,token}=createService()
  server.on('error',e=>{console.error(e.message);process.exitCode=1})
  server.listen(Number(process.env.PORT||8765),'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/#'+token
    console.log('Fieldbench session (keep this link private):\n'+url+'\nClose this process to end the session.')
    if(process.argv.includes('--open')){
      const bin=process.platform==='win32'?'rundll32':process.platform==='darwin'?'open':'xdg-open'
      const child=spawn(bin,process.platform==='win32'?['url.dll,FileProtocolHandler',url]:[url],{windowsHide:true,detached:true,stdio:'ignore'})
      child.on('error',()=>console.log('Open the printed link in your browser.'));child.unref()
    }
  })
}

