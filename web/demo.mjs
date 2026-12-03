import {analyze,cpuTicks} from './engine.mjs'
export const devices=[{id:'demo-a',model:'Pixel 7',state:'device'},{id:'demo-b',model:'Workshop handset',state:'device'}]
export function sample(id,step=0){
 const stressed=id==='demo-b', wave=Math.sin(step/4)
 const raw={properties:'[ro.product.model]: ['+(stressed?'Workshop handset':'Pixel 7')+']\n[ro.product.manufacturer]: ['+(stressed?'Example OEM':'Google')+']\n[ro.build.version.release]: [14]\n[ro.build.version.sdk]: [34]\n[ro.product.cpu.abi]: [arm64-v8a]',
 battery:'level: 68\nscale: 100\nUSB powered: true\nstatus: 2\ntechnology: Li-ion\ntemperature: '+Math.round((stressed?464:311)+wave*4)+'\nvoltage: 4010',
 memory:'MemTotal: 7850000 kB\nMemAvailable: '+Math.round(2800000+wave*250000)+' kB',
 storage:'Filesystem 1K-blocks Used Available Use% Mounted on\n/dev/block/dm-1 100000000 '+(stressed?'96000000 4000000 96%':'70000000 30000000 70%')+' /data',
 display:'Physical size: 1080x2400',density:'Physical density: 420',selinux:'Enforcing',kernel:'5.10 (simulated)',uptime:'12000.00 5000.00',
 features:'feature:android.hardware.camera\nfeature:android.hardware.sensor.accelerometer',apps:'package:example.workshop',systemApps:'package:com.android.settings',cpu:'cpu  '+(1000+step*15)+' 0 20 '+(3000+step*85)+' 0 0 0 0'}
 return {...analyze(raw),raw,cpu:cpuTicks(raw.cpu),errors:{},time:new Date().toISOString()}
}


