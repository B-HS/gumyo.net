import { resolve } from 'node:path'
import { z } from 'zod'
import { SITE_IDS } from '@shared/constants/site'
import { writeAccounts } from './accounts'
import { buildApp, clearDataCaches } from './build'
import { createProcessGroup, run } from './commands'
import { startGateway } from './gateway'
import { startHub, startServices, startUploadServer } from './hub'
import { MAIL_PATH } from './mailbox'
import { SITE_STACKS } from './sites'
import { APP_MODES, type AppMode, type AppSide, createSlot, readState, type SlotReport, writeState } from './slot'

const GUARD = resolve(import.meta.dir, 'outbound-guard.cjs')
const START_TIMEOUT_MS = 180_000

export const supervisorOptionsSchema = z.object({
    site: z.enum(SITE_IDS),
    slot: z.number(),
    old: z.enum(APP_MODES),
    new: z.enum(APP_MODES),
    directories: z.object({ hub: z.string(), hubSource: z.string(), old: z.string(), new: z.string() }),
})
export type SupervisorOptions = z.infer<typeof supervisorOptionsSchema>

const startedAt = Date.now()
const options = supervisorOptionsSchema.parse(JSON.parse(Bun.argv[2] ?? '{}'))
const { site, directories } = options
const slot = createSlot(options.slot, site)
const stack = SITE_STACKS[site]
const ended = new Map<string, string>()

const recordEnd = async (name: string, reason: string) => {
    console.error(`${name} 종료: ${reason}`)
    ended.set(name, reason)
    const state = await readState(slot.number)
    if (state?.pid === process.pid && state.phase === 'ready') await writeState(slot.number, { ...state, ended: Object.fromEntries(ended) })
}

const processes = createProcessGroup(slot.logs, recordEnd)

const servicesEnvironment: Record<string, string> = stack.needsServices ? { LOCAL_HUB_SERVICES_URL: slot.servicesUrl } : {}
const guardEnvironment = { NODE_OPTIONS: `--require "${GUARD}"`, ...servicesEnvironment }

const createServerCommand = async (side: AppSide, mode: AppMode, cwd: string) => {
    const port = String(slot.ports[side])
    const next = resolve(cwd, 'node_modules/.bin/next')
    if (mode === 'dev') return { command: [next, 'dev', '-p', port, '-H', 'localhost'], cwd }
    if (side === 'old') return { command: [next, 'start', '-p', port, '-H', 'localhost'], cwd }
    const served = resolve(slot.data, 'new-app')
    await run(['rsync', '-a', '--delete', '.next/standalone/', `${served}/`], { cwd })
    await Promise.all(
        ['public', '.next/static'].map(async (path) => run(['rsync', '-a', '--delete', `${path}/`, `${resolve(served, path)}/`], { cwd })),
    )
    return { command: ['node', 'server.js'], cwd: served }
}

const startApp = async (side: AppSide, backend: Promise<unknown>) => {
    const mode = options[side]
    if (mode === 'off') return null
    const url = `${slot.origins[side]}/`

    if (side === 'old') {
        if (stack.old === null) {
            await backend
            return processes.waitForAnswer('hub', `${slot.origins.hub}/admin/login`, START_TIMEOUT_MS)
        }
        if (stack.old.launcher !== undefined) {
            await backend
            processes.start(side, {
                command: ['bun', '--no-env-file', '--preload', GUARD, stack.old.launcher],
                cwd: resolve(directories.old, 'apps', site),
                environment: {
                    ...stack.old.createEnvironment(slot),
                    ...servicesEnvironment,
                    PORT: String(slot.ports.old),
                    LOCAL_HUB_ASSETS: resolve(slot.data, 'assets'),
                },
            })
            return processes.waitForAnswer(side, url, START_TIMEOUT_MS)
        }
    }

    const cwd = side === 'old' ? resolve(directories.old, 'apps', site) : directories.new
    const environment = {
        ...guardEnvironment,
        ...(side === 'old' ? stack.old?.createEnvironment(slot) : stack.createNewEnvironment(slot)),
    }
    await clearDataCaches(cwd)
    if (mode === 'start') {
        await backend
        await buildApp({ side, cwd, hubDirectory: directories.hubSource, environment, log: processes.getLogPath(`${side}-build`) })
    }
    processes.start(side, {
        ...(await createServerCommand(side, mode, cwd)),
        environment: { ...environment, PORT: String(slot.ports[side]), HOSTNAME: 'localhost' },
    })
    await backend
    return processes.waitForAnswer(side, url, START_TIMEOUT_MS)
}

const startBackend = async () => {
    if (stack.needsServices) {
        await startServices(slot, directories.hub, (await stack.createFixtures?.(directories)) ?? [])
        startGateway({
            slot,
            hubServerUrl: stack.hub === undefined ? null : `http://127.0.0.1:${slot.ports.server}`,
            signedFileUrl: stack.hub?.signedFileUrl,
        })
    }
    const [hub] = await Promise.all([
        stack.hub === undefined
            ? null
            : startHub(slot, processes, {
                  hubDirectory: directories.hub,
                  sourceDirectory: directories.hubSource,
                  oldDirectory: directories.old,
                  hasConsole: stack.hub.hasConsole ?? false,
                  signedFileUrl: stack.hub.signedFileUrl,
                  hubApp: stack.hub.hubApp,
                  appEnvironment: stack.hub.createEnvironment?.(slot),
              }),
        stack.hub?.hasUpload ? startUploadServer(slot, processes, directories.hub) : null,
    ])
    await stack.prepare?.({ slot, directories, ownerId: hub?.ownerId ?? null })
}

const start = async (): Promise<SlotReport> => {
    const backend = startBackend()
    const [accounts, oldStatus, newStatus] = await Promise.all([writeAccounts(slot), startApp('old', backend), startApp('new', backend), backend])
    const oldOrigin = stack.old === null ? slot.origins.hub : slot.origins.old
    return {
        site,
        slot: slot.number,
        old: options.old === 'off' ? null : oldOrigin,
        new: options.new === 'off' ? null : slot.origins.new,
        hub: stack.hub === undefined ? null : slot.origins.hub,
        mail: stack.hasMail ? `${slot.origins.hub}${MAIL_PATH}` : null,
        status: { old: oldStatus, new: newStatus },
        accounts,
        logs: slot.logs,
        seconds: Math.round((Date.now() - startedAt) / 100) / 10,
    }
}

const finish = async (change: { phase: 'ready'; report: SlotReport } | { phase: 'failed'; error: string }) => {
    const state = await readState(slot.number)
    if (state?.pid === process.pid) await writeState(slot.number, { ...state, ...change, ended: Object.fromEntries(ended) })
}

await Bun.stdin.text()
try {
    await finish({ phase: 'ready', report: await start() })
} catch (error) {
    console.error(error)
    await finish({ phase: 'failed', error: error instanceof Error ? error.message : String(error) })
    process.exit(1)
}
