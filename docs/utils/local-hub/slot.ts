import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { z } from 'zod'
import { SITE_IDS, type SiteId } from '@shared/constants/site'
import { readProcessStart } from './commands'

const FIRST_PORT = 31_000
const PORTS_PER_SLOT = 10
const MAX_SLOT = 99
const WORK_DIRECTORY = process.env.LOCAL_HUB_WORK_DIR ?? resolve(tmpdir(), 'gumyo-local-hub')

export const APP_SIDES = ['old', 'new'] as const
export type AppSide = (typeof APP_SIDES)[number]

export const APP_MODES = ['dev', 'start', 'off'] as const
export type AppMode = (typeof APP_MODES)[number]

export const ROLES = ['admin', 'editor', 'operator', 'staff', 'user', 'guest'] as const
export type Role = (typeof ROLES)[number]

const reportSchema = z.object({
    site: z.enum(SITE_IDS),
    slot: z.number(),
    old: z.string().nullable(),
    new: z.string().nullable(),
    hub: z.string().nullable(),
    mail: z.string().nullable(),
    status: z.object({ old: z.number().nullable(), new: z.number().nullable() }),
    accounts: z.partialRecord(z.enum(ROLES), z.string()),
    logs: z.string(),
    seconds: z.number(),
})
export type SlotReport = z.infer<typeof reportSchema>

const stateSchema = z.object({
    site: z.enum(SITE_IDS),
    phase: z.enum(['starting', 'ready', 'failed']),
    pid: z.number(),
    startedAt: z.string(),
    databases: z.array(z.string()),
    apps: z.array(z.string()),
    ended: z.record(z.string(), z.string()),
    report: reportSchema.optional(),
    error: z.string().optional(),
})
export type SlotState = z.infer<typeof stateSchema>

const ownerSchema = z.object({ pid: z.number(), startedAt: z.string() })
type Owner = z.infer<typeof ownerSchema>

export const readSlotNumber = (value: string | undefined) => {
    const slot = Number(value)
    if (!Number.isInteger(slot) || slot < 1 || slot > MAX_SLOT) throw new Error(`--slot 은 1 부터 ${MAX_SLOT} 까지의 정수다`)
    return slot
}

const getSlotDirectory = (slot: number) => resolve(WORK_DIRECTORY, `slot-${slot}`)

const getStatePath = (slot: number) => resolve(getSlotDirectory(slot), 'state.json')

const getLockPath = (slot: number) => resolve(getSlotDirectory(slot), 'start.lock')

export const isRunning = async ({ pid, startedAt }: Owner) => (await readProcessStart(pid)) === startedAt

export const createSlot = (number: number, site: SiteId) => {
    const directory = getSlotDirectory(number)
    const firstPort = FIRST_PORT + number * PORTS_PER_SLOT
    const ports = { hub: firstPort, server: firstPort + 1, services: firstPort + 2, upload: firstPort + 3, old: firstPort + 4, new: firstPort + 5 }
    const domain = `${site}.localhost`

    return {
        number,
        site,
        domain,
        directory,
        logs: resolve(directory, 'logs'),
        data: resolve(directory, 'data'),
        accounts: resolve(directory, 'accounts'),
        ports,
        servicesUrl: `http://127.0.0.1:${ports.services}`,
        internalHubUrl: `http://127.0.0.1:${ports.hub}`,
        origins: {
            hub: `http://hub.${domain}:${ports.hub}`,
            upload: `http://upload.${domain}:${ports.upload}`,
            old: `http://old.${domain}:${ports.old}`,
            new: `http://${domain}:${ports.new}`,
        },
        databases: { hub: `local_hub_${number}`, old: `local_hub_${number}_old`, new: `local_hub_${number}_new` },
    }
}

export type Slot = ReturnType<typeof createSlot>

export const getSqlitePath = ({ data }: Slot, side: AppSide) => resolve(data, `${side}.db`)

export const prepareDirectories = async ({ logs, data, accounts }: Slot) => {
    await Promise.all([logs, data, accounts].map((path) => mkdir(path, { recursive: true })))
}

export const readState = async (slot: number) => {
    const state = Bun.file(getStatePath(slot))
    if (!(await state.exists())) return null
    return stateSchema.parse(await state.json())
}

export const writeState = async (slot: number, state: SlotState) => {
    const path = getStatePath(slot)
    const temporary = `${path}.${crypto.randomUUID()}`
    await Bun.write(temporary, JSON.stringify(state, null, 4))
    await rename(temporary, path)
}

export const readReport = async (slot: number, sides: readonly AppSide[] = APP_SIDES) => {
    const state = await readState(slot)
    if (state?.report === undefined) throw new Error(`slot ${slot} 이 떠 있지 않다`)
    const advice = `stop --slot ${slot} 뒤에 다시 start 한다`
    if (!(await isRunning(state))) throw new Error(`slot ${slot} 의 감독 프로세스가 끝났다. ${advice}`)
    const unused: string[] = APP_SIDES.filter((side) => !sides.includes(side))
    const [ended] = Object.entries(state.ended).filter(([name]) => !unused.includes(name))
    if (ended === undefined) return state.report
    const [name, reason] = ended
    throw new Error(`slot ${slot} 의 ${name} 프로세스가 도중에 끝났다(${reason}). ${resolve(state.report.logs, `${name}.log`)} 를 보고 ${advice}`)
}

export const removeState = async (slot: number) => rm(getStatePath(slot), { force: true })

export const isStarting = async (slot: number) => {
    const lock = Bun.file(getLockPath(slot))
    if (!(await lock.exists())) return false
    const text = await lock.text()
    return text === '' || isRunning(ownerSchema.parse(JSON.parse(text)))
}

export const unlockSlot = async (slot: number) => rm(getLockPath(slot), { force: true })

export const lockSlot = async (slot: number) => {
    await mkdir(getSlotDirectory(slot), { recursive: true })
    const owner: Owner = { pid: process.pid, startedAt: await readProcessStart(process.pid) }
    try {
        await writeFile(getLockPath(slot), JSON.stringify(owner), { flag: 'wx' })
    } catch (error) {
        if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error
        const reason = (await isStarting(slot))
            ? '이미 시작하는 중이다. 끝나기를 기다리거나 다른 번호를 쓴다'
            : `앞선 start 가 도중에 끊겼다. stop --slot ${slot} 을 먼저 한다`
        throw new Error(`slot ${slot}: ${reason}`)
    }
}

export const listSlotNumbers = async () => {
    const paths = await Array.fromAsync(new Bun.Glob('slot-*/state.json').scan({ cwd: WORK_DIRECTORY })).catch(() => [])
    return paths.map((path) => Number(/^slot-(\d+)/.exec(path)?.[1])).toSorted((left, right) => left - right)
}
