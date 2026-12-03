import { Adb, AdbDaemonTransport } from 'https://esm.sh/@yume-chan/adb@2'
import { AdbDaemonWebUsbDeviceManager } from 'https://esm.sh/@yume-chan/adb-daemon-webusb@2.3.2'
import CredentialStore from 'https://esm.sh/@yume-chan/adb-credential-web@2.1.0'
import { analyze, cpuTicks, probes } from './engine.mjs'

const connect = document.getElementById('usb')
const status = document.getElementById('status')
const manager = AdbDaemonWebUsbDeviceManager.BROWSER
let adb, model, pending
const groups = {
 inspect: ['properties','battery','memory','storage','display','density','uptime','kernel','selinux'],
 monitor: ['battery','memory','cpu'],
 inventory: ['features','apps','systemApps']
}
window.fieldbenchUsb = async path => {
 if (path === 'devices') return {devices: adb ? [{id:'usb',model,state:'device'}] : []}
 const group = groups[path.split('/')[1]]
 if (!adb || !group) throw Error('Connect an authorized Android phone first.')
 const session = adb
 if (pending === session) throw Error('A device read is already running.')
 pending = session
 try {
  const raw = {}, errors = {}
  for (const name of group) {
   if (adb !== session) throw Error('The phone disconnected.')
   try {
    const shell = session.subprocess.shellProtocol
    if (shell) {
     const result = await shell.spawnWaitText(probes[name])
     if (result.exitCode !== 0) throw Error(result.stderr || 'Probe failed')
     raw[name] = result.stdout
    } else {
     raw[name] = await session.subprocess.noneProtocol.spawnWaitText(probes[name])
    }
   } catch (error) {
    errors[name] = error.message
   }
  }
  if (adb !== session) throw Error('The phone disconnected.')
  return {...analyze(raw),raw,errors,cpu:cpuTicks(raw.cpu),time:new Date().toISOString()}
 } finally {
  if (pending === session) pending = undefined
 }
}
function disconnected() {
 adb = undefined
 connect.textContent = 'Connect Android'
 window.dispatchEvent(new Event('fieldbench-usb-change'))
}
connect.disabled = !manager
if (!manager) status.textContent = 'Open this page in Chrome or Edge to connect an Android phone over USB.'
connect.addEventListener('click', async () => {
 connect.disabled = true
 let connection
 try {
  if (adb) {
   await adb.close()
   disconnected()
   return
  }
  const phone = await manager.requestDevice()
  if (!phone) return
  status.textContent = 'Unlock the phone and approve the USB debugging prompt.'
  connection = await phone.connect()
  const transport = await AdbDaemonTransport.authenticate({
   connection, serial: 'fieldbench-usb', credentialStore: new CredentialStore('Fieldbench')
  })
  const session = adb = new Adb(transport)
  model = phone.name || 'Android handset'
  connect.textContent = 'Disconnect Android'
  session.disconnected.then(() => { if (adb === session) disconnected() }, () => { if (adb === session) disconnected() })
  window.dispatchEvent(new Event('fieldbench-usb-change'))
 } catch (error) {
  await connection?.readable.cancel().catch(() => {})
  status.textContent = 'USB connection failed. ' + error.message
 } finally {
  connect.disabled = false
 }
})
