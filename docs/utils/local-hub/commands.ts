import { spawn, type Subprocess } from 'bun'
import { openSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { resolve } from 'node:path'

const POLL_MS = 100
const OUTPUT_TAIL_LENGTH = 2000

export const LOOPBACK_ADDRESSES = ['127.0.0.1', '::1']

export const BASE_ENVIRONMENT = {
    PATH: process.env.PATH ?? '',
    HOME: homedir(),
    TMPDIR: tmpdir(),
    TZ: 'UTC',
    NEXT_TELEMETRY_DISABLED: '1',
}

type RunOptions = { cwd?: string; environment?: Record<string, string>; input?: string; log?: string }

export const run = async (command: string[], { cwd, environment = {}, input, log }: RunOptions = {}) => {
    const child = spawn(command, {
        cwd,
        env: { ...BASE_ENVIRONMENT, ...environment },
        stdin: input === undefined ? 'ignore' : new Blob([input]),
        stdout: 'pipe',
        stderr: 'pipe',
    })
    const [output, errors, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
    if (log !== undefined) await Bun.write(log, `${output}${errors}`)
    if (exitCode !== 0) {
        const detail = `${output}\n${errors}`.trim().slice(-OUTPUT_TAIL_LENGTH)
        throw new Error(`${command.slice(0, 4).join(' ')} 실패(${exitCode})${log === undefined ? '' : ` ${log}`}\n${detail}`)
    }
    return output
}

export const readProcessStart = async (pid: number) => (await run(['ps', '-o', 'lstart=', '-p', String(pid)]).catch(() => '')).trim()

export type StartOptions = { command: string[]; cwd: string; environment: Record<string, string> }

export const createProcessGroup = (logs: string, handleEnd: (name: string, reason: string) => void) => {
    const children = new Map<string, Subprocess>()

    const getLogPath = (name: string) => resolve(logs, `${name}.log`)

    const start = (name: string, { command, cwd, environment }: StartOptions) => {
        const log = openSync(getLogPath(name), 'w')
        const child = spawn(command, {
            cwd,
            env: { ...BASE_ENVIRONMENT, ...environment },
            stdin: 'ignore',
            stdout: log,
            stderr: log,
            onExit: (_, exitCode, signal) => handleEnd(name, String(exitCode ?? signal)),
        })
        children.set(name, child)
        return child
    }

    const waitForAnswer = async (name: string, url: string, timeoutMs: number) => {
        const deadline = Date.now() + timeoutMs
        while (Date.now() < deadline) {
            const child = children.get(name)
            if (child !== undefined && (child.exitCode !== null || child.signalCode !== null)) {
                const log = await Bun.file(getLogPath(name)).text()
                throw new Error(`${name} 이 시작하다 끝났다. ${getLogPath(name)}\n${log.trim().slice(-OUTPUT_TAIL_LENGTH)}`)
            }
            const status = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(deadline - Date.now()) }).then(
                (response) => response.status,
                () => null,
            )
            if (status !== null) return status
            await Bun.sleep(POLL_MS)
        }
        throw new Error(`${name} 이 ${timeoutMs / 1000}초 안에 답하지 않았다. ${getLogPath(name)}`)
    }

    return { start, waitForAnswer, getLogPath }
}

export type ProcessGroup = ReturnType<typeof createProcessGroup>
