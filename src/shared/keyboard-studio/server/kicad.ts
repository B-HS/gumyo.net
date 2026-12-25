import 'server-only'
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { access, constants, cp, mkdir, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { ApiError } from '@shared/api/api-error'
import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import type { RenderArtifactName } from '@shared/keyboard-studio/constants/render-artifact'
import { getKeyboardEnv, getSystemEnv } from '@shared/keyboard-studio/server/env'

type RenderJobInput = {
    cli: string
    pcb: string
    sch?: string
    pro?: string
    includeSwitchModels?: boolean
    timeoutMs?: number
}

type RenderArtifact = { name: RenderArtifactName; ok: boolean; error?: string }

const execFileAsync = promisify(execFile)

const DEFAULT_CLI_PATH = '/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli'
const CLI_BINARY_NAME = 'kicad-cli'
const WORK_BASE = path.join(tmpdir(), 'keyboard-studio-kicad')
const SWITCH_MODEL_DIR = path.join(process.cwd(), 'vendor', 'keyboard-studio', '3dmodels')
const SHARED_MODEL_DIRS = [
    ['SharedSupport', '3dmodels'],
    ['share', 'kicad', '3dmodels'],
]
const MODEL_DIR_VARIABLES = ['KICAD8_3DMODEL_DIR', 'KICAD9_3DMODEL_DIR', 'KICAD10_3DMODEL_DIR']
const JOB_MAX_AGE_MS = 60 * 60 * 1000
const RENDER_TIMEOUT_MS = 120_000
const MAX_BUFFER_BYTES = 64 * BYTES_PER_MEGABYTE
const MAX_LOGGED_ERROR_LENGTH = 2_000
const FRONT_LAYERS = 'F.Cu,F.SilkS,F.Mask,Edge.Cuts'
const BACK_LAYERS = 'B.Cu,B.SilkS,B.Mask,Edge.Cuts'
const BUSY_MESSAGE = 'Another render is running. Try again in a moment.'

const FAILURE_REASON = {
    TIMEOUT: 'KiCad took too long and was stopped.',
    KICAD_ERROR: 'KiCad could not export this file.',
    NO_OUTPUT: 'KiCad finished without creating a file.',
    NO_SCHEMATIC: 'No schematic was sent.',
} as const

let isRendering = false

const exists = async (candidate: string, mode = constants.F_OK) => {
    try {
        await access(candidate, mode)
        return true
    } catch {
        return false
    }
}

const findExisting = async (candidates: readonly string[], mode?: number) => {
    for (const candidate of candidates) {
        if (await exists(candidate, mode)) return candidate
    }
    return null
}

export const getArtifactPath = (id: string, name: RenderArtifactName) => path.join(WORK_BASE, id, name)

export const resolveKicadCli = () => {
    const configured = getKeyboardEnv().KICAD_CLI
    const searchDirs = (getSystemEnv().PATH ?? '').split(path.delimiter).filter((directory) => directory !== '')

    return findExisting(
        [
            ...(configured === undefined ? [] : [configured]),
            DEFAULT_CLI_PATH,
            ...searchDirs.map((directory) => path.join(directory, CLI_BINARY_NAME)),
        ],
        constants.X_OK,
    )
}

const removeStaleJobs = async () => {
    const entries = await readdir(WORK_BASE, { withFileTypes: true })
    const oldestAllowed = Date.now() - JOB_MAX_AGE_MS
    const jobDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => path.join(WORK_BASE, entry.name))

    await Promise.allSettled(
        jobDirs.map(async (jobDir) => {
            const { mtimeMs } = await stat(jobDir)
            if (mtimeMs < oldestAllowed) await rm(jobDir, { recursive: true, force: true })
        }),
    )
}

const createModelDirArgs = async (cli: string) => {
    const installDir = path.resolve(path.dirname(await realpath(cli)), '..')
    const modelDir = await findExisting(SHARED_MODEL_DIRS.map((segments) => path.join(installDir, ...segments)))
    return modelDir === null ? [] : MODEL_DIR_VARIABLES.flatMap((name) => ['-D', `${name}=${modelDir}`])
}

const logFailure = (subject: string, error: unknown) =>
    console.error(`[kicad] ${subject}`, (error instanceof Error ? error.message : String(error)).slice(0, MAX_LOGGED_ERROR_LENGTH))

const isTimeout = (error: unknown) =>
    error instanceof Error && 'killed' in error && error.killed === true && !('code' in error && typeof error.code === 'string')

const runRenderJob = async ({ cli, pcb, sch, pro, includeSwitchModels = false, timeoutMs = RENDER_TIMEOUT_MS }: RenderJobInput) => {
    const id = randomUUID()
    const jobDir = path.join(WORK_BASE, id)
    const pcbPath = path.join(jobDir, 'keyboard.kicad_pcb')
    const schPath = path.join(jobDir, 'keyboard.kicad_sch')

    await mkdir(jobDir, { recursive: true })
    await removeStaleJobs()
    await writeFile(pcbPath, pcb)
    if (sch) await writeFile(schPath, sch)
    if (pro) await writeFile(path.join(jobDir, 'keyboard.kicad_pro'), pro)
    if (includeSwitchModels) {
        await cp(SWITCH_MODEL_DIR, path.join(jobDir, '3dmodels'), { recursive: true }).catch((error: unknown) => logFailure('switch models', error))
    }

    const runCli = (args: readonly string[]) =>
        execFileAsync(cli, args, { cwd: jobDir, timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: MAX_BUFFER_BYTES })

    const exportArtifact = async (name: RenderArtifactName, run: (outputPath: string) => Promise<unknown>): Promise<RenderArtifact> => {
        const outputPath = getArtifactPath(id, name)
        try {
            await run(outputPath)
        } catch (error) {
            logFailure(name, error)
            return { name, ok: false, error: isTimeout(error) ? FAILURE_REASON.TIMEOUT : FAILURE_REASON.KICAD_ERROR }
        }
        return (await exists(outputPath)) ? { name, ok: true } : { name, ok: false, error: FAILURE_REASON.NO_OUTPUT }
    }

    const exportLayers = (name: RenderArtifactName, layers: string) =>
        exportArtifact(name, (outputPath) =>
            runCli([
                ...['pcb', 'export', 'svg', '--layers', layers],
                ...['--exclude-drawing-sheet', '--page-size-mode', '2', '--mode-single', '-o', outputPath, pcbPath],
            ]),
        )

    const exportSchematic = async (outputPath: string) => {
        const outputDir = path.join(jobDir, 'sch')
        await mkdir(outputDir)
        await runCli(['sch', 'export', 'svg', '-o', outputDir, schPath])
        const produced = (await readdir(outputDir)).find((file) => file.endsWith('.svg'))
        if (produced !== undefined) await rename(path.join(outputDir, produced), outputPath)
    }

    const exportBoard = async (outputPath: string) => {
        const modelArgs = includeSwitchModels ? ['--subst-models', ...(await createModelDirArgs(cli))] : []
        await runCli(['pcb', 'export', 'glb', ...modelArgs, '--force', '-o', outputPath, pcbPath])
    }

    const front = await exportLayers('pcb-front.svg', FRONT_LAYERS)
    const back = await exportLayers('pcb-back.svg', BACK_LAYERS)
    const schematic: RenderArtifact = sch
        ? await exportArtifact('schematic.svg', exportSchematic)
        : { name: 'schematic.svg', ok: false, error: FAILURE_REASON.NO_SCHEMATIC }
    const board = await exportArtifact('board.glb', exportBoard)

    return { id, artifacts: [front, back, schematic, board] }
}

/**
 * Renders one project with `kicad-cli`. Only one job runs at a time in a process, and a second call is rejected with `RATE_LIMITED`.
 * A failed export does not reject: its artifact carries a fixed sentence, and the original error goes to the server log.
 * @param input - the project sources, the path from `resolveKicadCli`, and an optional time limit for each export
 */
export const createRenderJob = async (input: RenderJobInput) => {
    if (isRendering) throw new ApiError('RATE_LIMITED', BUSY_MESSAGE)

    isRendering = true
    try {
        return await runRenderJob(input)
    } finally {
        isRendering = false
    }
}
