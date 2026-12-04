import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'

const source = await readFile(new URL('../web/usb.mjs', import.meta.url), 'utf8')

function setup({open, authenticate, close, authenticators = [], transfers = {}}) {
 const entries = []
 const view = {
  usb: {addEventListener(_, click) { this.click = click }},
  'usb-status': {},
  'usb-details': {},
  'usb-log': {
   replaceChildren() { entries.length = 0 },
   append(entry) { entries.push(entry) },
   get lastElementChild() { return entries.at(-1) },
   get childElementCount() { return entries.length }
  }
 }
 const window = {dispatchEvent() {}}
 const timers = new Map()
 const phone = {serial: 'private-serial', raw: {opened: true, close, ...transfers}, connect: open}
 vm.runInNewContext(source.replace(/^import [^\r\n]*\r?\n/gm, ''), {
  document: {getElementById: id => view[id], createElement: () => ({})},
  window, Event,
  setTimeout(callback, milliseconds) { timers.set(milliseconds, callback); return milliseconds },
  clearTimeout: milliseconds => timers.delete(milliseconds),
  AdbDaemonWebUsbDeviceManager: {BROWSER: {requestDevice: async () => phone}},
  AdbDaemonTransport: {authenticate},
  CredentialStore: class {},
  ADB_DEFAULT_AUTHENTICATORS: authenticators,
  AdbAuthType: {PublicKey: 3},
  Adb: class { constructor(transport) { Object.assign(this, transport) } }
 })
 return {
  click: view.usb.click,
  button: view.usb,
  log: () => entries.map(entry => entry.textContent).join('\n'),
  devices: async () => (await window.fieldbenchUsb('devices')).devices,
  timer: async milliseconds => {
   await new Promise(resolve => setImmediate(resolve))
   timers.get(milliseconds)()
  },
  phone
 }
}

test('authentication timeout closes a locked connection before allowing a fresh attempt', async () => {
 const auth = Promise.withResolvers()
 const readable = {locked: true, async cancel() { assert.equal(this.locked, false) }}
 let opens = 0
 const ui = setup({
  open: async () => { opens++; ui.phone.raw.opened = true; return {readable} },
  authenticate: ({serial}) => {
   assert.equal(serial, 'private-serial')
   return opens === 1 ? auth.promise : Promise.resolve({banner: {model: 'Vivo'}, disconnected: new Promise(() => {})})
  },
  async close() {
   ui.phone.raw.opened = false
   readable.locked = false
   auth.reject(Error('USB closed'))
  }
 })
 const first = ui.click()
 await ui.timer(30000)
 await first
 assert.equal((await ui.devices()).length, 0)
 assert.equal(ui.button.disabled, false)
 assert.match(ui.log(), /ADB authentication timed out/)
 assert.doesNotMatch(ui.log(), /private-serial/)
 await ui.click()
 assert.equal((await ui.devices())[0].model, 'Vivo')
})

test('a phone challenge and the public key handoff appear in the log', async () => {
 const ui = setup({
  open: async () => ({}),
  authenticators: [async function* (_, nextRequest) {
   await nextRequest()
   yield {arg0: 3, payload: 'private-test-data'}
  }],
  async authenticate({authenticators, credentialStore}) {
   const packets = authenticators[0](credentialStore, async () => ({arg0: 1}))
   assert.equal((await packets.next()).value.arg0, 3)
   await packets.return()
   return {banner: {}, disconnected: new Promise(() => {})}
  }
 })
 await ui.click()
 assert.match(ui.log(), /authentication challenge[\s\S]*Sending the browser public key[\s\S]*handshake complete/)
 assert.doesNotMatch(ui.log(), /private-test-data/)
})

test('USB transfer tracing separates completed writes from a pending reply and restores methods', async () => {
 const reply = Promise.withResolvers()
 const write = async (_, bytes) => ({status: 'ok', bytesWritten: bytes.length})
 const read = () => reply.promise
 const ui = setup({
  open: async () => ({readable: {locked: false, async cancel() {}}}),
  transfers: {transferOut: write, transferIn: read},
  async authenticate() {
   const incoming = ui.phone.raw.transferIn(1, 512)
   await ui.phone.raw.transferOut(2, new Uint8Array(24))
   await ui.phone.raw.transferOut(2, new Uint8Array(40))
   await incoming
  },
  async close() {
   ui.phone.raw.opened = false
   reply.reject(Error('USB closed'))
  }
 })
 const attempt = ui.click()
 await ui.timer(30000)
 await attempt
 assert.match(ui.log(), /USB read 1 \(endpoint 1\) started/)
 assert.match(ui.log(), /USB write 1 \(endpoint 2\) returned ok \(24 bytes\)/)
 assert.match(ui.log(), /USB write 2 \(endpoint 2\) returned ok \(40 bytes\)/)
 assert.doesNotMatch(ui.log(), /USB read 1 .*returned/)
 assert.equal(ui.phone.raw.transferIn, read)
 assert.equal(ui.phone.raw.transferOut, write)
})

test('an opening that outlives cleanup cannot enable a competing retry', async () => {
 const opening = Promise.withResolvers()
 const ui = setup({
  open: () => opening.promise,
  authenticate: () => assert.fail('Timed-out opening must not authenticate'),
  async close() { ui.phone.raw.opened = false }
 })
 const attempt = ui.click()
 await ui.timer(8000)
 await ui.timer(5000)
 await attempt
 assert.equal(ui.button.disabled, true)
 assert.match(ui.log(), /reload this page/)
 let canceled = false
 opening.resolve({readable: {async cancel() { canceled = true }}})
 await new Promise(resolve => setImmediate(resolve))
 assert.equal(canceled, true)
 assert.equal((await ui.devices()).length, 0)
})
