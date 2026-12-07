import {devices as demoDevices,sample} from './demo.mjs'
import {guide} from './guide.mjs'

const $=id=>document.getElementById(id)
const esc=v=>String(v??'Unavailable').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const hosted=Boolean(document.documentElement.dataset.usb)
let token=hosted?'':location.hash.slice(1)||sessionStorage.getItem('fieldbench-session')||''
if(!hosted&&location.hash){sessionStorage.setItem('fieldbench-session',token);history.replaceState(null,'',location.pathname)}
if(hosted){
 const syncRoute=()=>{document.documentElement.dataset.studio=String(location.hash==='#workbench')}
 window.addEventListener('hashchange',syncRoute)
 syncRoute()
}
let mode='live',tab='Inspection',list=[],id='',snap=null,inventory=null,observations={},samples=[],monitor=false,interval=5,series='Memory used (%)',timer,step=0,epoch=0,scanning=false,sequence=0,deviceSync=0,job={},selectedReport='',compareReport=''
if(document.documentElement.dataset.offline){mode='demo';$('mode').value='demo';$('mode').disabled=true}
const hardware={
 'Display uniformity':'Open solid white, black, red, green and blue images on the handset. Inspect the entire panel at normal brightness.',
 'Touchscreen':'In a drawing app on the handset, draw continuous lines through every edge and corner. Verify two-finger zoom.',
 'Loudspeaker':'Play a known audio clip. Listen for distortion and dropouts.',
 'Earpiece and microphone':'With consent, make a test call. Verify both directions with a second person.',
 'Front and rear cameras':'Switch lenses, focus on near and far objects and review a short test recording.',
 'Proximity sensor':'During a test call, cover and uncover the sensor and verify screen blanking.',
 'Orientation sensor':'Enable auto-rotate with permission, rotate the handset in a supported app, then restore the setting.',
 'GPS':'With location permission, verify a fix outdoors in a maps application.',
 'Wi-Fi and Bluetooth':'Verify data transfer on a known network and audio through a paired accessory.',
 'Buttons and vibration':'Operate each physical button and trigger vibration from the handset.',
 'Charging port':'Use a known-good cable and adapter. Observe charging continuity without stressing the connector.',
 'Biometric authentication':'Ask the owner to unlock using an enrolled biometric and record their observation.'
}
const say=s=>{$('status').textContent=s}
const badge=s=>`<span class="tag ${['Warning','Failed','Inconclusive'].includes(s)?'warn':''}">${esc(s)}</span>`
const panel=(title,body)=>`<section class="panel"><h2>${esc(title)}</h2>${body}</section>`
const table=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const btn=(action,title,primary=false)=>`<button data-act="${action}" class="${primary?'primary':''}">${esc(title)}</button>`
const key=()=>`fieldbench.reports.v1.${mode}`
const reports=()=>JSON.parse(localStorage.getItem(key())||'[]')
const device=()=>list.find(d=>d.id===id)
const checks=()=>Object.entries(hardware).map(([name,method])=>({name,method,result:observations[name]?.result||'Not Tested',evidence:observations[name]?.note||'-',confidence:observations[name]?'Technician observation':'Unavailable',severity:observations[name]?.result==='Failed'?'Review':'-',action:observations[name]?.result==='Failed'?'Reproduce the finding with a known-good reference.':'-'}))
const showChecks=rows=>table(['Test','Result','Evidence / next step'],rows.map(r=>[`${esc(r.name)}<br><small>${esc(r.method)}</small>`,badge(r.result),`${esc(r.evidence)}<br><small>${esc(r.action)}</small>`]))
async function api(path){
 if(document.documentElement.dataset.usb)return window.fieldbenchUsb ? window.fieldbenchUsb(path) : {devices:[]}
 const r=await fetch('/api/'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(90000)})
 const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');return data
}
function reset(){
 epoch++;clearTimeout(timer);monitor=false;scanning=false;snap=null;inventory=null;observations={};samples=[];job={};step=0
}
async function discover(quiet=false){
 const version=++deviceSync,current=mode
 try{
 const next=mode==='demo'?demoDevices:(await api('devices')).devices
 if(version!==deviceSync||current!==mode)return
 const previous=device(), choice=next.find(d=>d.id===id)||next.find(d=>d.state==='device')||next[0]
 if(id!==(choice?.id||'')||previous?.state!==choice?.state){reset();say('')}
 list=next;id=choice?.id||''
 $('device').innerHTML=list.length?list.map(d=>`<option value="${esc(d.id)}">${esc(d.model)} — ${esc(d.state==='device'?'Ready':d.state)}</option>`).join(''):'<option>No device</option>'
 $('device').value=id
 if(!quiet||!id||device()?.state!=='device')say(!id?(document.documentElement.dataset.usb?'Enable USB debugging, then select Connect Android.':'Waiting for a handset. Connect a USB data cable, enable USB debugging, and unlock the phone.'):device().state==='unauthorized'?'Unlock the handset and accept the USB debugging prompt.':device().state!=='device'?'Device is '+device().state+'. Reconnect it and check the debugging prompt.':'')
 if(!quiet||previous?.id!==id||previous?.state!==choice?.state)render()
 if(mode==='live'&&ready()&&!snap)await scan('inspect')
 }catch(e){if(version!==deviceSync||current!==mode)return;if(id)reset();list=[];id='';$('device').innerHTML='<option>Unavailable</option>';say(e.message);render()}
}
function ready(){return device()?.state==='device'}
async function scan(kind){
 if(!ready()||scanning)return
 const version=epoch,which=id;scanning=true;say('Reading '+device().model+'.');render()
 try{
 const data=mode==='demo'?sample(id,step++):await api(id+'/'+kind)
 if(version!==epoch||id!==which)return
 if(kind==='inventory')inventory=data.raw;else snap=data
 const missed=Object.keys(data.errors)
 say(missed.length?'Some probes were unavailable: '+missed.join(', '):'Reading completed at '+new Date(data.time).toLocaleTimeString())
 }catch(e){if(version===epoch)say(e.message)}
 finally{if(version===epoch){scanning=false;render()}}
}
function inspection(){
 const label=mode==='demo'?'Simulated device':ready()?'Authorized session':'Device connection'
 const summary=snap?`Android ${esc(snap.info.Android)} · API ${esc(snap.info.API)} · Last reading ${esc(new Date(snap.time).toLocaleString())}`:ready()?'Read battery, memory, storage and Android build information.':'Connect an Android handset or switch to Simulation to explore a sample inspection.'
 const h=`<section class="panel hero"><div><p class="eyebrow">${label}</p><h2>${esc(device()?.model||'Connect a handset')}</h2><p>${summary}</p></div>${ready()?btn('scan',scanning?'Reading.':'Run inspection',true):''}</section>`
 if(!snap && mode==='demo')return h+panel('Inspection profiles',table(['Handset','Sample condition'],[['Pixel 7','Routine inspection with normal readings'],['Workshop handset','Elevated battery temperature and low free storage']]))+panel('Inspect a connected handset',document.documentElement.dataset.hosted?'Download and extract the desktop kit, then follow the setup instructions in README.md to inspect a phone over ADB. <p><a href="/Fieldbench-desktop.zip" download>Download desktop kit</a></p>':'Follow the setup instructions in README.md and start the local launcher to inspect an authorized handset.')
 if(!snap && document.documentElement.dataset.usb)return h+panel('USB setup','<ol><li>Use Chrome or Edge and plug in your Android phone with a USB data cable.</li><li>Enable USB debugging and choose Connect Android.</li><li>Approve debugging on your phone. Fieldbench will run the inspection automatically.</li></ol>')
 if(!snap)return h+panel('Connection guide','<ol><li>Install Android SDK Platform Tools and enable USB debugging on the handset.</li><li>Use a data-capable cable and accept the computer fingerprint on the unlocked phone.</li><li>On Windows, verify the Android ADB interface driver in Device Manager. For wireless debugging, pair and connect using Platform Tools first.</li></ol>')
 const r=snap.reading
 const battery=`<section class="panel battery-panel"><h2>Battery</h2><div class="battery-gauge"><svg viewBox="0 0 180 104" aria-hidden="true"><path class="gauge-track" d="M 14 90 A 76 76 0 0 1 166 90" pathLength="100"/><path class="gauge-fill" d="M 14 90 A 76 76 0 0 1 166 90" pathLength="100" stroke-dasharray="${r.level??0} 100" ${r.level>0?'':'visibility="hidden"'}/></svg><strong>${r.level==null?'Unavailable':esc(r.level)+'%'}</strong></div><p>${r.temperature==null?'Temperature unavailable':`${esc(r.temperature)} °C sensor`}</p></section>`
 return h+`<div class="telemetry">${battery}<div class="metrics">${[['TEMPERATURE',r.temperature,' °C'],['VOLTAGE',r.voltage,' V'],['FREE STORAGE',r.freePercent,'%']].map(([k,v,u])=>`<div class="metric"><small>${k}</small><strong>${v==null?'-':esc(v)+u}</strong></div>`).join('')}</div></div>`+panel('Diagnostic findings',showChecks(snap.checks))+panel('Device information',table(['Property','Reported value'],Object.entries({...snap.info,'Charging state':r.charge,'Power source':r.source,'Battery technology':r.technology}).map(([k,v])=>[esc(k),esc(v)]))+`<details><summary>Probe evidence</summary><pre>${esc(Object.entries(snap.raw).map(([k,v])=>k+'\n'+v).join('\n\n'))}</pre></details>`)
}
function hw(){
 if(!ready())return panel('Hardware checks','Select an authorized handset to record an inspection.')
 return panel('Guided handset tests','<p>Perform each check on the selected handset. Enter the observation before recording a result.</p>'+Object.entries(hardware).map(([name,method],i)=>`<details><summary>${esc(name)} — ${esc(observations[name]?.result||'Not Tested')}</summary><p>${esc(method)}</p><label>Observation <input id="note${i}" maxlength="400" value="${esc(observations[name]?.note||'')}"></label> <select aria-label="Result" id="out${i}">${['Passed','Failed','Inconclusive','Not Supported'].map(s=>`<option ${s===observations[name]?.result?'selected':''}>${s}</option>`).join('')}</select> ${btn('hw'+i,'Record')}</details>`).join(''))
}
async function tick(){
 if(!monitor)return
 const v=epoch,seq=sequence
 try{
 const s=mode==='demo'?sample(id,step++):await api(id+'/monitor')
 if(v!==epoch||seq!==sequence||!monitor)return
 const prev=samples.at(-1)?.ticks,ticks=s.cpu,dt=prev&&ticks?ticks.total-prev.total:0
 samples.push({time:s.time,ticks,'CPU busy (%)':dt>0?Math.max(0,Math.min(100,Math.round(100*(1-(ticks.idle-prev.idle)/dt)))):null,'Memory used (%)':s.reading.availablePercent==null?null:100-s.reading.availablePercent,'Battery (°C)':s.reading.temperature})
 if(samples.length>120)samples.shift();say('')
 }catch(e){if(v===epoch&&seq===sequence){say(e.message);monitor=false}}
 if(v===epoch&&seq===sequence){if(tab==='Monitor')render();if(monitor)timer=setTimeout(tick,interval*1000)}
}
function monitorView(){
 return panel('Performance history',`<div class="controls"><label>Metric <select id="series">${['Memory used (%)','CPU busy (%)','Battery (°C)'].map(s=>`<option ${s===series?'selected':''}>${s}</option>`).join('')}</select></label><label>Interval <select id="interval">${[3,5,10,30].map(s=>`<option value="${s}" ${s===interval?'selected':''}>${s} s</option>`).join('')}</select></label>${ready()?btn('monitor',monitor?'Pause monitoring':'Start monitoring',true):''}</div><canvas id="graph" aria-label="History of selected metric"></canvas><p>${samples.length} samples — ${esc(series)} — Latest ${esc(samples.at(-1)?.[series]??'unavailable')}</p>${samples.length?btn('metrics','Export samples (CSV)'):''}`)
}
function graph(){
 const c=$('graph');if(!c)return
 c.width=Math.max(280,Math.round(c.getBoundingClientRect().width));c.height=190
 const g=c.getContext('2d'),points=samples.map(s=>s[series]),lo=Math.min(0,...points.filter(Number.isFinite)),hi=Math.max(series.includes('%')?100:50,...points.filter(Number.isFinite))
 const y=n=>160-(n-lo)/(hi-lo)*135
 g.font='12px system-ui';for(let i=0;i<=4;i++){let n=lo+(hi-lo)*i/4;g.fillStyle='#50685d';g.fillText(String(Math.round(n)),2,y(n));g.strokeStyle='#dae3db';g.beginPath();g.moveTo(34,y(n));g.lineTo(c.width,y(n));g.stroke()}
 g.strokeStyle='#12765e';g.fillStyle=g.strokeStyle;g.lineWidth=2;let last=null
 points.forEach((n,i)=>{if(n==null){last=null;return}const x=36+i*(c.width-42)/Math.max(points.length-1,1);if(last){g.beginPath();g.moveTo(...last);g.lineTo(x,y(n));g.stroke()}g.fillRect(x-2,y(n)-2,4,4);last=[x,y(n)]})
}
function inventor(){
 return panel('Installed software and features',`<p>Read package names and declared hardware features from the package manager. Feature declarations indicate availability only.</p>${ready()?btn('inv','Read inventory',true):''}`+(inventory?['apps','systemApps','features'].map(k=>`<details><summary>${esc({apps:'User packages',systemApps:'System packages',features:'Declared features'}[k])}</summary><pre>${esc(inventory[k]??'Unavailable')}</pre></details>`).join(''):''))
}
const formFields=['Business','Job card','Technician','Customer','Inspection stage','Reported problem','Remarks']
function reportHtml(r){
 return `<h2>${esc(r.job.Business||'Fieldbench')} — Diagnostic report</h2><p>${r.sim?'SIMULATED INSPECTION — ':''}${esc(r.id)} — ${esc(new Date(r.time).toLocaleString())}</p>${table(['Device','Android','Verified coverage'],[[esc(r.model),esc(r.info.Android),esc(r.coverage)]])}<p>${formFields.filter(f=>r.job[f]).map(f=>`<b>${esc(f)}</b> ${esc(r.job[f])}`).join('<br>')}</p>${showChecks(r.checks)}<p>Technician signature ____________________</p>`
}
function reportView(){
 const all=reports(),r=all.find(x=>x.id===selectedReport),comp=all.find(x=>x.id===compareReport)
 let out=panel('Inspection record',`<p>${snap?'Save the current readings and guided observations as a dated report.':'Run an inspection to begin a new report.'}</p>`+(snap?`<div class="grid form">${formFields.map(f=>`<label>${esc(f)}<input data-field="${esc(f)}" maxlength="300" value="${esc(job[f]||'')}"></label>`).join('')}</div>${btn('save','Save report',true)}`:''))
 out+=panel('Saved reports',all.length?`<label>Report <select id="pickReport"><option value="">Select report</option>${options(all,selectedReport)}</select></label> ${btn('clear','Delete report history')}`:'No saved reports in this workspace.')
 if(r){out+=panel('Report preview',reportHtml(r)+btn('print','Print / save PDF')+btn('json','JSON')+btn('csv','CSV')+btn('html','HTML'))
 out+=panel('Compare inspections',`<label>Compare with <select id="compare"><option value="">Select another report</option>${options(all.filter(x=>x.id!==r.id),compareReport)}</select></label>`+(comp?table(['Test',esc(comp.id),esc(r.id)],r.checks.map(t=>{const p=comp.checks.find(x=>x.name===t.name);return [esc(t.name),badge(p?.result||'Not Tested')+' '+esc(p?.evidence),badge(t.result)+' '+esc(t.evidence)]})):''))}
 return out
}
function options(all,sel){return all.map(x=>`<option value="${esc(x.id)}" ${sel===x.id?'selected':''}>${esc(x.job['Job card']||x.model)} — ${esc(x.id)}</option>`).join('')}
function render(){
 $('title').textContent=$('crumb').textContent=tab
 document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')})
 $('demoFlag').hidden=mode!=='demo'
 $('view').innerHTML=({Inspection:inspection,Guide:guide,Hardware:hw,Monitor:monitorView,Inventory:inventor,Reports:reportView}[tab])()
 if(scanning)document.querySelectorAll('[data-act="scan"],[data-act="inv"]').forEach(b=>b.disabled=true)
 if(tab==='Monitor')graph()
}
function csv(rows){return '\uFEFF'+rows.map(row=>row.map(x=>{let s=String(x??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
document.addEventListener('click',async e=>{
 const t=e.target.closest('button, a[data-act]');if(!t)return
 if(t.dataset.tab){if(tab==='Monitor'){sequence++;monitor=false;clearTimeout(timer)}tab=t.dataset.tab;render();return}
 const a=t.dataset.act
 if(a==='toggle-assembly'){
  const exploded=t.getAttribute('aria-pressed')!=='true'
  t.setAttribute('aria-pressed',String(exploded))
  t.textContent=exploded?'Exploded view':'Assembled view'
  $('anatomy').classList.toggle('assembled',!exploded)
  return
 }
 if(hosted&&['open-studio','open-practice','open-guide','close-studio'].includes(a)){
  e.preventDefault()
  const home=a==='close-studio'
  monitor=false;sequence++;clearTimeout(timer)
  document.documentElement.dataset.studio=String(!home)
  location.hash=home?'product':'workbench'
  if(home)return
  tab=a==='open-guide'?'Guide':'Inspection'
  const nextMode=a==='open-practice'?'demo':'live'
  if(mode!==nextMode){reset();mode=nextMode;list=[];id='';selectedReport=compareReport='';$('mode').value=mode}
  render();$('title').focus();await discover();return
 }
 if(a==='guide-start'){tab='Inspection';render();return}
 if(t.id==='refresh'){await discover();return}
 if(a==='scan'||a==='inv'){await scan(a==='inv'?'inventory':'inspect');return}
 if(a?.startsWith('hw')){let i=Number(a.slice(2)),note=$('note'+i).value.trim();if(!note){say('Enter the observed behavior first.');return}observations[Object.keys(hardware)[i]]={note,result:$('out'+i).value};say('Observation recorded for this inspection.');render();return}
 if(a==='monitor'){sequence++;monitor=!monitor;clearTimeout(timer);if(monitor)tick();render();return}
 if(a==='metrics'){const cols=['time','CPU busy (%)','Memory used (%)','Battery (°C)'];download(mode+'-samples.csv',csv([cols,...samples.map(s=>cols.map(k=>s[k]))]),'text/csv');return}
 if(tab!=='Reports')return
 try{
 const all=reports(),r=all.find(x=>x.id===selectedReport)
 if(a==='save'&&snap){
 const rows=[...snap.checks,...checks()],done=rows.filter(x=>['Passed','Warning','Failed'].includes(x.result)).length
 const record={id:(mode==='demo'?'SIM-':'FB-')+crypto.randomUUID().slice(0,12),sim:mode==='demo',time:new Date().toISOString(),sampleTime:snap.time,model:device().model,info:snap.info,readings:snap.reading,job:{...job},checks:rows,coverage:done+' / '+rows.length+' conclusive checks'}
 localStorage.setItem(key(),JSON.stringify([record,...all]));selectedReport=record.id;compareReport='';say('Report saved on this workstation.');render()
 }else if(a==='clear'&&confirm('Delete every saved report in this workspace?')){localStorage.removeItem(key());selectedReport=compareReport='';render()}
 else if(r&&a==='print'){$('printout').innerHTML=reportHtml(r);window.print()}
 else if(r&&a==='json')download(r.id+'.json',JSON.stringify(r,null,2),'application/json')
 else if(r&&a==='csv')download(r.id+'.csv',csv([['Report','Device','Test','Result','Evidence','Method','Next step'],...r.checks.map(c=>[r.id,r.model,c.name,c.result,c.evidence,c.method,c.action])]),'text/csv')
 else if(r&&a==='html')download(r.id+'.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Fieldbench report</title><main>'+reportHtml(r)+'</main></html>','text/html')
 }catch(err){say('Report operation failed: '+err.message)}
})
document.addEventListener('input',e=>{if(e.target.dataset.field)job[e.target.dataset.field]=e.target.value})
document.addEventListener('change',async e=>{
 switch(e.target.id){
 case 'mode':reset();mode=e.target.value;list=[];id='';selectedReport=compareReport='';say('');render();await discover();break
 case 'device':deviceSync++;reset();id=e.target.value;say('');render();if(mode==='live')await scan('inspect');break
 case 'series':series=e.target.value;render();break
 case 'interval':interval=Number(e.target.value);break
 case 'pickReport':selectedReport=e.target.value;compareReport='';render();break
 case 'compare':compareReport=e.target.value;render();break
 }
})
if(document.documentElement.dataset.usb)window.addEventListener('fieldbench-usb-change',()=>{if(mode==='live')discover()})
render();discover()
setInterval(()=>{if(!document.documentElement.dataset.usb&&!document.hidden&&!scanning&&mode==='live')discover(true)},12000)







