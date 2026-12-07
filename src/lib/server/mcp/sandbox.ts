import 'server-only'
import { spawn } from 'node:child_process'
import { join } from 'node:path'

const LIMITS = {
  memoryBytes: 32 * 1024 * 1024, sliceMs: 2000, calls: 40, callBytes: 64 * 1024,
  replyBytes: 512 * 1024, resultBytes: 200 * 1024,
}
const WALL_MS = 30_000
const MAX_CODE = 32 * 1024
let running = 0

export interface RunOutcome { ok: boolean; result?: unknown; error?: string; logs: string[] }

/**
 * Runs model-written JavaScript in QuickJS (WebAssembly) inside a separate Node process started
 * with the permission model: no file writes, no child processes, no workers, an empty environment.
 * `call` is the only door out and the caller decides what each operation may do.
 */
export async function runSandboxed(code: string, call: (id: string, args: unknown) => Promise<unknown>): Promise<RunOutcome> {
  if (code.length > MAX_CODE) return { ok: false, error: 'The code is too long (32 KB maximum).', logs: [] }
  if (running >= 2) return { ok: false, error: 'The sandbox is busy. Try again in a moment.', logs: [] }
  running++
  const root = /* turbopackIgnore: true */ process.cwd()
  const child = spawn(process.execPath, [
    '--permission',
    `--allow-fs-read=${join(root, 'node_modules')}`,
    `--allow-fs-read=${join(root, 'mcp')}`,
    '--max-old-space-size=96',
    join(root, 'mcp', 'runner.mjs'),
  ], { env: {} as NodeJS.ProcessEnv, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })

  return await new Promise<RunOutcome>((resolve) => {
    let settled = false
    let buffer = ''
    let stderr = ''
    const finish = (outcome: RunOutcome) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      running--
      child.kill('SIGKILL')
      resolve(outcome)
    }
    const timer = setTimeout(() => finish({ ok: false, error: 'The code took too long (30 s limit).', logs: [] }), WALL_MS)
    const write = (message: unknown) => { if (!settled && child.stdin.writable) child.stdin.write(JSON.stringify(message) + '\n') }

    child.stderr.on('data', (d) => { if (stderr.length < 2000) stderr += String(d) })
    child.on('error', () => finish({ ok: false, error: 'The sandbox could not start.', logs: [] }))
    child.on('close', () => finish({ ok: false, error: stderr.includes('ERR_ACCESS_DENIED') ? 'The sandbox was blocked by its own permissions.' : 'The sandbox stopped unexpectedly.', logs: [] }))
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      if (buffer.length > 2_000_000) return finish({ ok: false, error: 'The sandbox sent too much data.', logs: [] })
      let i
      while ((i = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, i)
        buffer = buffer.slice(i + 1)
        let m: { t?: string; payload?: string; result?: string; message?: string; logs?: unknown }
        try { m = JSON.parse(line) } catch { return finish({ ok: false, error: 'The sandbox sent an invalid message.', logs: [] }) }
        const logs = Array.isArray(m.logs) ? m.logs.slice(0, 40).map((l) => String(l).slice(0, 600)) : []
        if (m.t === 'done') {
          try { return finish({ ok: true, result: JSON.parse(String(m.result)), logs }) }
          catch { return finish({ ok: false, error: 'The result was not valid JSON.', logs }) }
        }
        if (m.t === 'error') return finish({ ok: false, error: String(m.message || 'Error').slice(0, 600), logs })
        if (m.t === 'call' && typeof m.payload === 'string') {
          let k = 0
          let id = ''
          let args: unknown
          try {
            const parsed = JSON.parse(m.payload)
            if (!Array.isArray(parsed) || parsed.length !== 3 || !Number.isInteger(parsed[0]) || typeof parsed[1] !== 'string') throw new Error()
            ;[k, id, args] = parsed
          } catch { return finish({ ok: false, error: 'The sandbox sent a malformed request.', logs: [] }) }
          call(id, args).then(
            (value) => write({ t: 'reply', k, json: JSON.stringify({ v: value === undefined ? null : value }) }),
            (error) => write({ t: 'reply', k, json: JSON.stringify({ e: String(error?.message || error).slice(0, 500) }) }),
          )
        }
      }
    })
    write({ t: 'run', code, limits: LIMITS })
  })
}
