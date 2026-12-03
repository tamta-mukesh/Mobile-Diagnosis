import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'

test('offline bundle inspects both profiles and persists isolated reports', async () => {
  const html = await readFile(new URL('../Fieldbench-Demo.html', import.meta.url), 'utf8')
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
  const elements = new Map()
  const handlers = {}
  const saved = new Map()
  const get = id => {
    if (!elements.has(id)) elements.set(id, {value: '', innerHTML: '', textContent: ''})
    return elements.get(id)
  }
  const document = {
    documentElement: {dataset: {offline: 'true'}},
    getElementById: get,
    querySelectorAll: () => [],
    addEventListener: (name, handler) => {handlers[name] = handler}
  }
  vm.runInNewContext(script, {
    document, location: {hash: ''}, sessionStorage: {getItem: () => null},
    localStorage: {getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v)},
    crypto, setInterval: () => {}, clearTimeout
  })
  const click = dataset => handlers.click({target:{closest:()=>({dataset})}})
  await click({act:'scan'})
  assert.match(get('view').innerHTML,/31\.1 °C/)
  await click({tab:'Reports'})
  await click({act:'save'})
  const [record] = JSON.parse(saved.get('fieldbench.reports.v1.demo'))
  assert.equal(record.sim,true)
  assert.equal(record.coverage,'4 / 16 conclusive checks')
  assert.equal(saved.has('fieldbench.reports.v1.live'),false)
  await handlers.change({target:{id:'device',value:'demo-b'}})
  await click({tab:'Inspection'})
  await click({act:'scan'})
  assert.match(get('view').innerHTML,/Warning/)
  assert.match(get('view').innerHTML,/46\.4 °C/)
})
