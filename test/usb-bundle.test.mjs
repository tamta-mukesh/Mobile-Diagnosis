import test from 'node:test'
import assert from 'node:assert/strict'
import {AdbDaemonTransport, AdbDaemonWebUsbConnection} from '../dist/usb-driver.mjs'

test('the hosted WebADB bundle writes the real ADB header and payload', {timeout: 2000}, async () => {
 const reply = Promise.withResolvers()
 const sent = Promise.withResolvers()
 const writes = []
 const raw = {
  transferIn: () => reply.promise,
  async transferOut(_, bytes) {
   writes.push(bytes.slice())
   if (writes.length === 2) sent.resolve()
   return {status: 'ok', bytesWritten: bytes.byteLength}
  }
 }
 const endpoint = {endpointNumber: 1, packetSize: 512}
 const connection = new AdbDaemonWebUsbConnection({raw}, endpoint, endpoint, new EventTarget())
 const authentication = assert.rejects(AdbDaemonTransport.authenticate({
  serial: 'test-device', connection, credentialStore: {}
 }), /Simulated unplug/)
 await sent.promise
 reply.reject(Error('Simulated unplug'))
 await authentication
 assert.equal(writes[0].byteLength, 24)
 assert.equal(new TextDecoder().decode(writes[0].slice(0, 4)), 'CNXN')
 assert.match(new TextDecoder().decode(writes[1]), /^host::features=/)
})
