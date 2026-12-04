import { Adb, AdbAuthType, AdbDaemonTransport, ADB_DEFAULT_AUTHENTICATORS } from 'https://esm.sh/@yume-chan/adb@2.6.4'
import { AdbDaemonWebUsbDeviceManager } from 'https://esm.sh/@yume-chan/adb-daemon-webusb@2.3.2?deps=@yume-chan/adb@2.6.4'
import CredentialStore from 'https://esm.sh/@yume-chan/adb-credential-web@2.1.0'
import { analyze, cpuTicks, probes } from './engine.mjs'

const connect = document.getElementById('usb')
const status = document.getElementById('usb-status')
const details = document.getElementById('usb-details')
const log = document.getElementById('usb-log')
const manager = AdbDaemonWebUsbDeviceManager.BROWSER
let adb, model, pending

async function withTimeout(operation, milliseconds, message) {
 let timer
 try {
  return await Promise.race([operation, new Promise((_, reject) => {
   timer = setTimeout(() => reject(Error(message)), milliseconds)
  })])
 } finally {
  clearTimeout(timer)
 }
}

function report(message) {
 status.textContent = message
 if (log.lastElementChild?.textContent === message) return
 const entry = document.createElement('li')
 entry.textContent = message
 log.append(entry)
 if (log.childElementCount > 30) log.firstElementChild.remove()
 details.hidden = false
}

function authenticate(phone, connection, report) {
 const store = new CredentialStore('Fieldbench')
 let challengeSeen = false
 return AdbDaemonTransport.authenticate({
  serial: phone.serial,
  connection,
  credentialStore: {
   iterateKeys: () => store.iterateKeys(),
   generateKey: () => {
    report('Creating a browser USB debugging key.')
    return store.generateKey()
   }
  },
  authenticators: ADB_DEFAULT_AUTHENTICATORS.map(authenticator => async function* (credentials, nextRequest) {
   for await (const packet of authenticator(credentials, async () => {
    const request = await nextRequest()
    if (!challengeSeen) {
     challengeSeen = true
     report('Phone replied with an ADB authentication challenge.')
    }
    return request
   })) {
    report(packet.arg0 === AdbAuthType.PublicKey
     ? 'Sending the browser public key. Unlock the phone and approve USB debugging if prompted.'
     : 'Trying a saved browser USB debugging key.')
    yield packet
   }
  })
 })
}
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
else status.textContent = 'Connect an Android phone with USB debugging enabled.'
connect.addEventListener('click', async () => {
 connect.disabled = true
 let phone, opening, connection, authentication, active = true, safeToRetry = true
 try {
  if (adb) {
   const session = adb
   disconnected()
   try {
    await withTimeout(Promise.resolve(session.close()), 5000, 'Disconnect timed out.')
    report('Android disconnected.')
   } catch (error) {
    // The transport owns the streams until close finishes.
    safeToRetry = false
    report(`${error.message} Unplug the phone and reload this page before reconnecting.`)
    details.open = true
   }
   return
  }
  log.replaceChildren()
  report('Choose your Android phone in the browser USB picker.')
  phone = await manager.requestDevice()
  if (!phone) {
   report('No phone selected.')
   return
  }
  report('Opening USB and claiming the Android debugging interface.')
  opening = phone.connect()
  connection = await withTimeout(opening, 8000, 'USB setup timed out.')
  report('USB interface claimed. Sending ADB handshake and waiting for the phone.')
  authentication = authenticate(phone, connection, message => { if (active) report(message) })
  const transport = await withTimeout(authentication, 30000, 'ADB authentication timed out.')
  const session = adb = new Adb(transport)
  model = transport.banner.model || phone.name || 'Android handset'
  connect.textContent = 'Disconnect Android'
  report('ADB handshake complete. Android connected.')
  const lost = () => {
   if (adb !== session) return
   disconnected()
   report('Android USB connection ended.')
  }
  session.disconnected.then(lost, lost)
  window.dispatchEvent(new Event('fieldbench-usb-change'))
 } catch (error) {
  active = false
  const stage = status.textContent
  const failure = `${error.message || 'USB connection failed.'} Last stage: ${stage}`
  report(failure)
  details.open = true
  if (phone) {
   // Authentication owns both stream locks. Close the USB handle to interrupt
   // transfers, then let the library release its locks before another attempt.
   const close = async () => { if (phone.raw.opened) await phone.raw.close() }
   const cleanup = Promise.allSettled([close(), opening?.then(
    async lateConnection => {
     if (!connection) {
      await lateConnection.readable.cancel()
      await close()
     }
    }, async () => { await close() }
   ), authentication?.then(transport => transport.close(), () => {})]).then(async results => {
    await close()
    if (results.some(result => result.status === 'rejected')) throw Error('USB cleanup failed.')
    if (connection && !connection.readable.locked) await connection.readable.cancel()
  })
   try {
    await withTimeout(cleanup, 5000, 'USB cleanup timed out.')
   } catch {
    safeToRetry = false
   }
  }
  report(safeToRetry ? 'Select Connect Android to retry. Close other ADB tools if the interface is busy.'
   : 'Unplug the phone and reload this page before reconnecting.')
 } finally {
  connect.disabled = !safeToRetry
 }
})
