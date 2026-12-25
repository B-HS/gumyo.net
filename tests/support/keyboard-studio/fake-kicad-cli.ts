import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

type FakeOutcome = 'ok' | 'fail' | 'empty' | 'hang'

type FakeOutput = 'pcb-front.svg' | 'pcb-back.svg' | 'sch' | 'board.glb'

const COMMAND_BY_OUTCOME = {
    ok: 'if [ -d "$out" ]; then echo "<svg/>" > "$out/keyboard.svg"; else echo "<svg/>" > "$out"; fi',
    fail: 'echo "cannot open $out" >&2; exit 3',
    empty: 'exit 0',
    hang: 'exec sleep 20',
} as const satisfies Record<FakeOutcome, string>

export const createFakeKicadCli = async (directory: string, outcomes: Partial<Record<FakeOutput, FakeOutcome>> = {}) => {
    const cli = path.join(directory, 'kicad-cli')
    const logPath = path.join(directory, 'calls.log')
    const branches = Object.entries(outcomes).map(([output, outcome]) => `${output}) ${COMMAND_BY_OUTCOME[outcome]} ;;`)
    const script = [
        '#!/bin/sh',
        `echo "$*" >> '${logPath}'`,
        'while [ "$1" != "-o" ]; do shift; done',
        'out="$2"',
        'case "$(basename "$out")" in',
        ...branches,
        `*) ${COMMAND_BY_OUTCOME.ok} ;;`,
        'esac',
    ].join('\n')

    await mkdir(directory, { recursive: true })
    await writeFile(cli, script)
    await chmod(cli, 0o755)

    return { cli, readCalls: async () => (await readFile(logPath, 'utf8')).trim().split('\n') }
}
