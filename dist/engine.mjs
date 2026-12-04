export const probes = {
  properties: ['getprop'], battery: ['dumpsys','battery'], memory: ['cat','/proc/meminfo'],
  storage: ['df','-k','/data'], display: ['wm','size'], density: ['wm','density'],
  uptime: ['cat','/proc/uptime'], kernel: ['uname','-r'], selinux: ['getenforce'],
  features: ['pm','list','features'], apps: ['pm','list','packages','-3'],
  systemApps: ['pm','list','packages','-s'], cpu: ['cat','/proc/stat']
}
export const fields = {
  Manufacturer:'ro.product.manufacturer', Model:'ro.product.model', Brand:'ro.product.brand',
  Product:'ro.product.name', Codename:'ro.product.device', Android:'ro.build.version.release',
  API:'ro.build.version.sdk', Patch:'ro.build.version.security_patch', Build:'ro.build.display.id',
  Fingerprint:'ro.build.fingerprint', ABI:'ro.product.cpu.abi', Chipset:'ro.soc.model',
  Bootloader:'ro.bootloader', 'Verified boot':'ro.boot.verifiedbootstate','Flash lock':'ro.boot.flash.locked'
}
const finite = x => x != null && String(x).trim() && Number.isFinite(Number(x)) ? Number(x) : null
export function analyze(raw) {
  const lines = Object.fromEntries((raw.battery||'').split(/\r?\n/).filter(l=>l.includes(':')).map(l=>{
    let i=l.indexOf(':');return [l.slice(0,i).trim(),l.slice(i+1).trim()]
  }))
  const props=Object.fromEntries([...(raw.properties||'').matchAll(/^\[([^\]]+)\]: \[(.*)\]$/gm)].map(m=>[m[1],m[2]]))
  const info=Object.fromEntries(Object.entries(fields).map(([k,p])=>[k,props[p]||null]))
  const mem=k=>finite((raw.memory||'').match(new RegExp('^'+k+':\\s+(\\d+) kB','m'))?.[1])
  const diskRows=(raw.storage||'').trim().split(/\r?\n/)
  // df is scoped to /data. Some Android builds report a child mount for it.
  const diskRow=diskRows.findLast(l=>/\s\/data\s*$/.test(l))||diskRows.findLast(l=>/\s\/data\/\S+\s*$/.test(l))
  const disk=diskRow?.trim().split(/\s+/)
  const percent=(a,b)=>a!==null&&b>0&&a>=0&&a<=b?Math.round(100*a/b):null
  const temp=finite(lines.temperature), volt=finite(lines.voltage)
  const reading={level:percent(finite(lines.level),finite(lines.scale)),temperature:temp===null?null:temp/10,
    voltage:volt===null?null:volt/1000, charge:{1:'Unknown',2:'Charging',3:'Discharging',4:'Idle',5:'Full'}[lines.status]||null,
    source:['AC','USB','Wireless','Dock'].filter(k=>lines[k+' powered']==='true').join(', ')||null,
    technology:lines.technology||null, ramAvailable:mem('MemAvailable'), ramTotal:mem('MemTotal'),
    freeKiB:finite(disk?.at(-3)), totalKiB:finite(disk?.at(-5))}
  reading.freePercent=percent(reading.freeKiB,reading.totalKiB)
  reading.availablePercent=percent(reading.ramAvailable,reading.ramTotal)
  const row=(name,v,flag,evidence,action,method)=>({name,result:v===null?'Inconclusive':flag?'Warning':'Passed',evidence:v===null?'Reading unavailable':evidence,action:v===null?'Repeat the reading and check device support.':flag?action:'No follow-up indicated by this reading.',method,confidence:v===null?'Unavailable':'Single sample',severity:v===null?'Unknown':flag?'Review':'Routine'})
  const checks=[
    row('Battery level reporting',reading.level,false,reading.level+'%','', 'dumpsys battery · level divided by scale'),
    row('Battery temperature screen',reading.temperature,reading.temperature>=45||reading.temperature<0,reading.temperature+' °C','Let the device idle and repeat the measurement. Consult model-specific service limits.','dumpsys battery · review outside 0–44.9 °C'),
    row('Data partition headroom',reading.freePercent,reading.freePercent<10,reading.freePercent+'% available','Review storage with the owner, then repeat.','df -k /data · review below 10% free'),
    row('Available memory screen',reading.availablePercent,reading.availablePercent<10,reading.availablePercent+'% available','Repeat during the reported slowdown.','/proc/meminfo · review below 10% available')
  ]
  return {info,reading,checks}
}
export function cpuTicks(raw) {
  const vals=/^cpu\s+([\d ]+)/m.exec(raw||'')?.[1].trim().split(/\s+/).map(Number)
  if(!vals||vals.length<4)return null
  return {total:vals.slice(0,8).reduce((a,b)=>a+b,0),idle:vals[3]+(vals[4]||0)}
}

