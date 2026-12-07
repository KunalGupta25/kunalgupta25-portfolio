// Sandbox runner for the MCP "execute" tool. It runs in its OWN child process, started by
// src/lib/server/mcp/sandbox.ts with Node's permission model (no file writes, no child
// processes, no workers, no native addons) and an empty environment. It holds no secrets: the
// only thing guest code can do is call api.call(operationId, args), and the parent decides
// whether each call is allowed. Treat everything in here, and everything it sends, as untrusted.
import { getQuickJS } from 'quickjs-emscripten'

const MAX_LINE = 1_000_000
const send = (message) => process.stdout.write(JSON.stringify(message) + '\n')

let limits
let code
let started = false
let finished = false
let sliceStart = 0
const pending = new Set()
let seq = 0

function end(message) {
  if (finished) return
  finished = true
  send(message)
  setTimeout(() => process.exit(0), 20)
}

async function main(job) {
  const QuickJS = await getQuickJS()
  const vm = QuickJS.newContext()
  vm.runtime.setMemoryLimit(limits.memoryBytes)
  vm.runtime.setMaxStackSize(512 * 1024)
  // CPU guard: a single stretch of guest code may not run for longer than this.
  vm.runtime.setInterruptHandler(() => finished || Date.now() - sliceStart > limits.sliceMs)

  sliceStart = Date.now()
  const bridge = vm.newFunction('send', (wire) => {
    const json = vm.getString(wire)
    if (json.length > limits.callBytes) throw new Error('Arguments are too large')
    if (++seq > limits.calls) throw new Error('Too many api.call() requests in one run')
    const [k] = JSON.parse(json)
    pending.add(k)
    send({ t: 'call', payload: json })
    return vm.undefined
  })
  vm.setProp(vm.global, '__send', bridge)
  bridge.dispose()

  vm.unwrapResult(vm.evalCode(`(() => {
    const post = globalThis.__send; delete globalThis.__send
    const waiting = Object.create(null); let n = 0
    const logs = []
    const text = (v) => { try { return typeof v === 'string' ? v : JSON.stringify(v) } catch { return String(v) } }
    const log = (...a) => { if (logs.length < 40) logs.push(a.map(text).join(' ').slice(0, 600)) }
    globalThis.console = Object.freeze({ log, info: log, warn: log, error: log })
    globalThis.api = Object.freeze({
      call: (id, args) => new Promise((resolve, reject) => {
        const k = ++n
        waiting[k] = [resolve, reject]
        try { post(JSON.stringify([k, String(id), args === undefined ? null : args])) }
        catch (e) { delete waiting[k]; reject(e) }
      }),
    })
    globalThis.__deliver = (k, json) => {
      const w = waiting[k]; delete waiting[k]
      if (!w) return
      const m = JSON.parse(json)
      if ('e' in m) w[1](new Error(String(m.e))); else w[0](m.v)
    }
    globalThis.__logs = () => JSON.stringify(logs)
  })()`)).dispose()

  const deliver = vm.getProp(vm.global, '__deliver')
  const readLogs = vm.getProp(vm.global, '__logs')
  const grab = (fn) => {
    try {
      const r = vm.callFunction(fn, vm.undefined)
      if (r.error) { r.error.dispose(); return [] }
      const text = vm.getString(r.value); r.value.dispose()
      return JSON.parse(text)
    } catch { return [] }
  }
  const describe = (handle) => {
    try {
      const value = vm.dump(handle)
      if (value && typeof value === 'object') return `${value.name || 'Error'}: ${value.message || ''}`.slice(0, 600)
      return String(value).slice(0, 600)
    } catch { return 'Error' }
  }

  sliceStart = Date.now()
  const result = vm.evalCode(
    `(async () => { const out = await (async () => {\n${code}\n})(); return JSON.stringify(out === undefined ? null : out) })()`,
    'guest.js',
  )
  if (result.error) {
    const detail = describe(result.error)
    return end({ t: 'error', message: detail, logs: grab(readLogs) })
  }
  const promise = result.value

  const pump = () => {
    if (finished) return
    sliceStart = Date.now()
    const jobs = vm.runtime.executePendingJobs(256)
    if (jobs.error) return end({ t: 'error', message: describe(jobs.error), logs: grab(readLogs) })
    const state = vm.getPromiseState(promise)
    if (state.type === 'fulfilled') {
      const text = vm.typeof(state.value) === 'string' ? vm.getString(state.value) : 'null'
      if (text.length > limits.resultBytes) return end({ t: 'error', message: 'The result is too large. Return fewer fields or rows.', logs: grab(readLogs) })
      return end({ t: 'done', result: text, logs: grab(readLogs) })
    }
    if (state.type === 'rejected') return end({ t: 'error', message: describe(state.error), logs: grab(readLogs) })
    if (!pending.size) return end({ t: 'error', message: 'The code stopped waiting without returning a value.', logs: grab(readLogs) })
  }

  pump()
  job.onReply = (k, json) => {
    if (finished || !pending.delete(k)) return
    if (json.length > limits.replyBytes) json = JSON.stringify({ e: 'That reply was too large. Ask for fewer fields or rows.' })
    sliceStart = Date.now()
    const a = vm.newNumber(k)
    const b = vm.newString(json)
    const r = vm.callFunction(deliver, vm.undefined, a, b)
    a.dispose(); b.dispose()
    if (r.error) { const d = describe(r.error); r.error.dispose(); return end({ t: 'error', message: d, logs: grab(readLogs) }) }
    r.value.dispose()
    pump()
  }
}

const job = { onReply: null }
let buffer = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  buffer += chunk
  if (buffer.length > MAX_LINE * 2) return end({ t: 'error', message: 'Protocol error' })
  let i
  while ((i = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, i)
    buffer = buffer.slice(i + 1)
    if (line.length > MAX_LINE) return end({ t: 'error', message: 'Protocol error' })
    let m
    try { m = JSON.parse(line) } catch { return end({ t: 'error', message: 'Protocol error' }) }
    if (m.t === 'run' && !started) {
      started = true
      code = String(m.code)
      limits = m.limits
      main(job).catch((e) => end({ t: 'error', message: String(e?.message || e).slice(0, 300) }))
    } else if (m.t === 'reply' && job.onReply) {
      try { job.onReply(Number(m.k), String(m.json)) } catch (e) { end({ t: 'error', message: String(e?.message || e).slice(0, 300) }) }
    }
  }
})
process.stdin.on('end', () => process.exit(0))
