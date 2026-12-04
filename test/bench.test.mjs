import test from 'node:test'
import assert from 'node:assert/strict'
import {createService,parseDevices} from '../server.mjs'
import {analyze,cpuTicks} from '../engine.mjs'
test('missing and malformed values never pass',()=>{
 for(const raw of [{},{battery:'level: 0\nscale: 0\ntemperature: invalid',memory:'MemAvailable: 5 kB'}]){
 assert.ok(analyze(raw).checks.every(r=>r.result==='Inconclusive'))}
})
test('available zero differs from missing, boundaries remain explicit',()=>{
 const {reading,checks}=analyze({battery:'level: 0\nscale: 100\ntemperature: 450\nvoltage: 3980',storage:'disk 100 92 8 92% /data',memory:'MemTotal: 100 kB\nMemAvailable: 10 kB'})
 assert.equal(reading.level,0);assert.equal(reading.voltage,3.98);assert.equal(reading.freePercent,8)
 assert.deepEqual(checks.map(r=>r.result),['Passed','Warning','Warning','Passed'])
})
test('CPU ticks exclude guest double counting',()=>{assert.deepEqual(cpuTicks('cpu  2 3 4 5 6 7 8 9 100 100'),{total:44,idle:11});assert.equal(cpuTicks('denied'),null)})
test('storage accepts the Vivo data mount and excludes unrelated mount points',()=>{
 const vivo='/dev/block/dm-3 53343704 42045688 11150560 80% /data/user/0'
 assert.equal(analyze({storage:vivo}).reading.freePercent,21)
 assert.equal(analyze({storage:'disk 100 92 8 92% /data\n'+vivo}).reading.freePercent,8)
 assert.equal(analyze({storage:vivo.replace('/data/user/0','/data_other')}).reading.freePercent,null)
})
test('device parser preserves authorization and separates identical models',()=>{
 const rows=parseDevices('a device model:Pixel_7\nb unauthorized\nc offline\nd device model:Pixel_7','key')
 assert.equal(rows[0].model,'Pixel 7');assert.equal(new Set(rows.map(r=>r.id)).size,4);assert.equal(rows[2].state,'offline')
})
test('HTTP inspection, reconnection, filtering and security boundaries',async t=>{
 let state='device', calls=[]
 const adb=async args=>{calls.push(args);if(args[0]==='devices')return 'privateSerial '+state+' model:Android\nother unauthorized'
 if(args.at(-1)==='getprop')return '[ro.product.model]: [Android]\n[ro.serialno]: [privateSerial]'
 if(args.at(-1)==='battery')return 'level: 50\nscale: 100\nserial number: privateSerial'
 if(args.at(-1)==='/proc/meminfo')throw Error('denied')
 return ''}
 const {server,token}=createService(adb);await new Promise(ok=>server.listen(0,'127.0.0.1',ok));t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port,headers={Authorization:'Bearer '+token}
 const request=(path,method,h)=>new Promise((resolve,reject)=>{
   const req={method,url:path,headers:{host:new URL(base).host,...Object.fromEntries(Object.entries(h).map(([k,v])=>[k.toLowerCase(),v]))}}
   let status=200
   const res={setHeader(){},writeHead(s){status=s},end(body){resolve({status,json:async()=>JSON.parse(body)})}}
   server.listeners('request')[0](req,res).catch(reject)
 })
 const get=(p,h=headers)=>request(p,'GET',h)
 assert.equal((await get('/api/devices',{})).status,401);assert.equal((await get('/api/devices',{...headers,Origin:'https://foreign.example'})).status,403)
 assert.equal((await request('/api/devices','POST',headers)).status,405)
 const dev=await(await get('/api/devices')).json();assert.equal(dev.devices.length,2);assert.ok(!JSON.stringify(dev).includes('privateSerial'))
 const path='/api/'+dev.devices[0].id
 let r=await(await get(path+'/inspect')).json();assert.equal(r.reading.level,50);assert.ok(r.errors.memory);assert.ok(!JSON.stringify(r).includes('privateSerial'))
 assert.ok(calls.some(a=>a.join(' ')==='-s privateSerial shell dumpsys battery'))
 state='offline';assert.equal((await get(path+'/monitor')).status,409);state='device';assert.equal((await get(path+'/monitor')).status,200)
 assert.equal((await get(path+'/shell')).status,404)
 for(const f of ['/','/app.mjs','/engine.mjs','/demo.mjs','/style.css'])assert.equal((await get(f)).status,200)
})

