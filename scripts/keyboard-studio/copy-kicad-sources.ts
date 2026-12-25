import { join } from 'node:path'
import { extractSymbolBlock } from '@scripts/keyboard-studio/build-symbols'
import { VENDOR_DIR } from '@scripts/keyboard-studio/generated-file'

const KICAD_SHARED_DIR = '/Applications/KiCad/KiCad.app/Contents/SharedSupport'
const SWITCH_LIBRARY = 'Button_Switch_Keyboard.pretty'
const SWITCH_SIZES = ['1.00u', '1.25u', '1.50u', '1.75u', '2.00u', '2.00u_Vertical', '2.25u', '2.75u']
const SYMBOLS = [
    { library: 'Switch', name: 'SW_Push' },
    { library: 'Device', name: 'D' },
]

const copySwitch = async (size: string) => {
    const fileName = `SW_Cherry_MX_${size}_PCB.kicad_mod`
    const source = await Bun.file(join(KICAD_SHARED_DIR, 'footprints', SWITCH_LIBRARY, fileName)).text()
    await Bun.write(join(VENDOR_DIR, 'footprints', SWITCH_LIBRARY, fileName), source)
}

const readLibraryVersion = (source: string) => {
    const version = /\(version\s+(\d+)\)/.exec(source)?.[1]
    if (version === undefined) throw new Error('심볼 라이브러리에 버전이 없다')
    return version
}

const wrapAsLibrary = (symbol: string, version: string) =>
    [
        '(kicad_symbol_lib',
        `\t(version ${version})`,
        '\t(generator "keebforge-build-symbols")',
        '\t(generator_version "10.0")',
        ...symbol.split('\n').map((line) => `\t${line}`),
        ')',
        '',
    ].join('\n')

const copySymbol = async ({ library, name }: (typeof SYMBOLS)[number]) => {
    const source = await Bun.file(join(KICAD_SHARED_DIR, 'symbols', `${library}.kicad_sym`)).text()
    await Bun.write(join(VENDOR_DIR, 'symbols', `${name}.kicad_sym`), wrapAsLibrary(extractSymbolBlock(source, name), readLibraryVersion(source)))
}

if (import.meta.main) {
    await Promise.all([...SWITCH_SIZES.map(copySwitch), ...SYMBOLS.map(copySymbol)])
    process.stdout.write('설치된 KiCad 의 원본을 vendor/keyboard-studio 로 복사했다\n')
}
