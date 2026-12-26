import { spawn } from 'node:child_process'
import { openSync } from 'node:fs'
import { exists, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { isSiteId, SITE_IDS, type SiteId } from '@shared/constants/site'
import { LOOPBACK_ADDRESSES, readProcessStart } from './commands'
import { dropDatabases } from './database'
import { getHubBinary, getOwnerIdPath } from './hub'
import { type Directories, SITE_STACKS } from './sites'
import {
    APP_MODES,
    createSlot,
    isRunning,
    isStarting,
    listSlotNumbers,
    lockSlot,
    prepareDirectories,
    readSlotNumber,
    readState,
    removeState,
    type Slot,
    type SlotState,
    unlockSlot,
    writeState,
} from './slot'
import type { SupervisorOptions } from './supervisor'

const ROOT = resolve(import.meta.dir, '../../..')
const POLL_MS = 100
const STOP_TIMEOUT_MS = 10_000
const USAGE = `사용법
  bun --no-env-file docs/utils/local-hub/stack.ts start <사이트> --slot <번호> [--old dev|start|off] [--new dev|start|off]
  bun --no-env-file docs/utils/local-hub/stack.ts stop --slot <번호>
  bun --no-env-file docs/utils/local-hub/stack.ts status

사이트: ${SITE_IDS.join(', ')}`

const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
        'slot': { type: 'string' },
        'old': { type: 'string', default: 'dev' },
        'new': { type: 'string', default: 'dev' },
        'hub-dir': { type: 'string', default: process.env.HUB_DIR ?? '' },
        'trender-hub-dir': { type: 'string', default: process.env.TRENDER_HUB_DIR ?? '' },
        'badge-hub-dir': { type: 'string', default: process.env.BADGE_HUB_DIR ?? '' },
        'old-dir': { type: 'string', default: process.env.APPS_REPO_DIR ?? resolve(ROOT, '../gumyo.net-apps') },
        'new-dir': { type: 'string', default: ROOT },
    },
})

const readMode = (name: 'old' | 'new') => {
    const mode = APP_MODES.find((candidate) => candidate === values[name])
    if (mode === undefined) throw new Error(`--${name} 은 ${APP_MODES.join(', ')} 가운데 하나다`)
    return mode
}

const isGroupAlive = (pid: number) => {
    try {
        return process.kill(-pid, 0)
    } catch {
        return false
    }
}

const signalGroup = (pid: number, signal: NodeJS.Signals) => {
    if (isGroupAlive(pid)) process.kill(-pid, signal)
}

const stopProcesses = async ({ pid, startedAt }: SlotState) => {
    const current = await readProcessStart(pid)
    if (current !== '' && current !== startedAt) return
    signalGroup(pid, 'SIGTERM')
    const deadline = Date.now() + STOP_TIMEOUT_MS
    while (isGroupAlive(pid) && Date.now() < deadline) await Bun.sleep(POLL_MS)
    signalGroup(pid, 'SIGKILL')
}

const clean = async (number: number, state: SlotState) => {
    const slot = createSlot(number, state.site)
    await stopProcesses(state)
    await dropDatabases(state.databases)
    await Promise.all([slot.data, slot.accounts].map((path) => rm(path, { recursive: true, force: true })))
    await removeState(number)
    return slot
}

const checkPorts = ({ ports, number }: Slot) => {
    for (const port of Object.values(ports)) {
        for (const hostname of LOOPBACK_ADDRESSES) {
            try {
                Bun.listen({ hostname, port, socket: { data: () => undefined } }).stop(true)
            } catch {
                throw new Error(`포트 ${port} 를 다른 프로그램이 쓴다. slot ${number} 말고 다른 번호를 고른다`)
            }
        }
    }
}

const checkDirectories = async (site: SiteId, directories: Directories) => {
    const stack = SITE_STACKS[site]
    if (stack.needsServices && values['hub-dir'] === '') throw new Error('HUB_DIR 에 hub 를 받은 폴더를 넣는다. README 의 준비를 따른다')
    const checks: [boolean, string, string][] = [
        [stack.hub !== undefined, getOwnerIdPath(directories.old), 'APPS_REPO_DIR(옛 앱의 폴더)'],
        [stack.old !== null && values.old !== 'off', resolve(directories.old, 'apps', site, 'node_modules'), 'APPS_REPO_DIR'],
        [values.new !== 'off', resolve(directories.new, 'node_modules/.bin/next'), '새 앱 폴더에서 bun install'],
        [stack.needsServices, resolve(directories.hub, 'tools/compare/node_modules'), 'HUB_DIR 와 tools/compare 의 bun install'],
        [stack.hub !== undefined, getHubBinary(directories.hubSource), 'hub 빌드'],
        [stack.hub !== undefined, resolve(directories.hubSource, 'database/migrations'), 'hub 의 버전'],
    ]
    for (const [isNeeded, path, hint] of checks) {
        if (isNeeded && !(await exists(path))) throw new Error(`${path} 가 없다. ${hint} 을 확인한다. README 의 준비를 따른다`)
    }
    if (await exists(resolve(directories.old, 'src/proxy.ts'))) throw new Error(`옛 앱 폴더에 새 앱이 섞여 있다: ${directories.old}`)
}

const listAppDirectories = (site: SiteId, directories: Directories) => [
    ...(SITE_STACKS[site].old === null || values.old === 'off' ? [] : [resolve(directories.old, 'apps', site)]),
    ...(values.new === 'off' ? [] : [directories.new]),
]

const checkAppsAreFree = async (apps: string[]) => {
    for (const number of await listSlotNumbers()) {
        const state = await readState(number)
        const taken = state?.apps.find((app) => apps.includes(app))
        if (state === null || taken === undefined || !(await isRunning(state))) continue
        throw new Error(
            `slot ${number} 이 ${taken} 을 띄워 뒀다. 한 폴더의 앱은 한 slot 에서만 띄운다. 필요 없는 쪽을 --old off 나 --new off 로 뺀다`,
        )
    }
}

const waitForSupervisor = async (slot: number) => {
    while (true) {
        const state = await readState(slot)
        if (state === null) throw new Error(`slot ${slot} 이 시작하는 동안 꺼졌다`)
        if (state.phase !== 'starting') return state
        if (!(await isRunning(state))) {
            // It may have written why it ended after the first read.
            const last = await readState(slot)
            return last !== null && last.phase !== 'starting' ? last : { ...state, phase: 'failed' as const, error: '감독 프로세스가 끝났다' }
        }
        await Bun.sleep(POLL_MS)
    }
}

const getHubSource = (site: SiteId) => {
    const ownDirectories: Partial<Record<SiteId, string>> = { badge: values['badge-hub-dir'], trender: values['trender-hub-dir'] }
    const ownDirectory = ownDirectories[site] ?? ''
    return ownDirectory === '' ? values['hub-dir'] : ownDirectory
}

const startSlot = async (site: SiteId, slot: Slot) => {
    const [oldMode, newMode] = [readMode('old'), readMode('new')]
    const directories = {
        hub: resolve(values['hub-dir']),
        hubSource: resolve(getHubSource(site)),
        old: resolve(values['old-dir']),
        new: resolve(values['new-dir']),
    }

    const previous = await readState(slot.number)
    if (previous !== null && (await isRunning(previous))) {
        throw new Error(`slot ${slot.number} 에 ${previous.site} 가 떠 있다. 다른 번호를 쓰거나 stop --slot ${slot.number} 를 먼저 한다`)
    }
    if (previous !== null) await clean(slot.number, previous)
    await checkDirectories(site, directories)
    const apps = listAppDirectories(site, directories)
    await checkAppsAreFree(apps)
    checkPorts(slot)
    await prepareDirectories(slot)

    const options: SupervisorOptions = { site, slot: slot.number, old: oldMode, new: newMode, directories }
    const log = openSync(resolve(slot.logs, 'supervisor.log'), 'w')
    const supervisor = spawn('bun', ['--no-env-file', resolve(import.meta.dir, 'supervisor.ts'), JSON.stringify(options)], {
        cwd: slot.directory,
        detached: true,
        stdio: ['pipe', log, log],
    })
    if (supervisor.pid === undefined) throw new Error('감독 프로세스를 시작하지 못했다')
    await writeState(slot.number, {
        site,
        phase: 'starting',
        pid: supervisor.pid,
        startedAt: await readProcessStart(supervisor.pid),
        databases: SITE_STACKS[site].listDatabases(slot),
        apps,
        ended: {},
    })
    supervisor.stdin?.end()
    supervisor.unref()

    const state = await waitForSupervisor(slot.number)
    if (state.phase === 'failed' || state.report === undefined) {
        await clean(slot.number, state)
        throw new Error(`${state.error ?? '시작하지 못했다'}\n기록: ${slot.logs}`)
    }
    console.log(JSON.stringify(state.report))
}

const start = async () => {
    const [, site] = positionals
    if (!isSiteId(site)) throw new Error(USAGE)
    const slot = createSlot(readSlotNumber(values.slot), site)
    await lockSlot(slot.number)
    try {
        await startSlot(site, slot)
    } finally {
        await unlockSlot(slot.number)
    }
}

const stop = async () => {
    const number = readSlotNumber(values.slot)
    const [state, isBusy] = await Promise.all([readState(number), isStarting(number)])
    if (!isBusy) await unlockSlot(number)
    if (state === null) return console.log(JSON.stringify({ slot: number, stopped: false, reason: isBusy ? '시작하는 중이다' : '떠 있지 않다' }))
    const { logs } = await clean(number, state)
    console.log(JSON.stringify({ slot: number, site: state.site, stopped: true, databases: state.databases, logs }))
}

const describePhase = async (state: SlotState) => {
    if (!(await isRunning(state))) return 'dead'
    return Object.keys(state.ended).length > 0 ? 'broken' : state.phase
}

const showStatus = async () => {
    for (const number of await listSlotNumbers()) {
        const state = await readState(number)
        if (state === null) continue
        const { site, report, ended } = state
        const phase = await describePhase(state)
        console.log(JSON.stringify({ slot: number, site, phase, ...(phase === 'broken' ? { ended } : {}), old: report?.old, new: report?.new }))
    }
}

const COMMANDS: Record<string, () => Promise<void>> = { start, stop, status: showStatus }

try {
    const command = COMMANDS[positionals[0] ?? '']
    if (command === undefined) throw new Error(USAGE)
    await command()
    process.exit(0)
} catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
}
