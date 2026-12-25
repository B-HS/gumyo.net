import { join, relative } from 'node:path'
import { findMatchingParen } from '@entities/keyboard-studio/kicad/s-expression'
import { emitStringConstant, ENTITIES_DIR, formatGeneratedFile, omitNodes, VENDOR_DIR } from '@scripts/keyboard-studio/generated-file'

const KICAD_10_FLAGS = ['in_pos_files', 'duplicate_pin_numbers_are_jumpers']

export const SYMBOL_DATA_PATH = join(ENTITIES_DIR, 'sch', 'symbol-data.ts')

export const extractSymbolBlock = (source: string, symbolName: string) => {
    const openIndex = source.indexOf(`(symbol "${symbolName}"`)
    if (openIndex === -1) throw new Error(`심볼 "${symbolName}" 이 없다`)
    const closeIndex = findMatchingParen(source, openIndex)
    if (closeIndex === -1) throw new Error(`심볼 "${symbolName}" 의 괄호가 맞지 않는다`)
    return source.slice(openIndex, closeIndex + 1)
}

const readSymbol = async (symbolName: string) => {
    const library = await Bun.file(join(VENDOR_DIR, 'symbols', `${symbolName}.kicad_sym`)).text()
    return omitNodes(extractSymbolBlock(library, symbolName).replaceAll('\n\t', '\n'), KICAD_10_FLAGS)
}

export const buildSymbolData = async () => {
    const [switchSymbol, diodeSymbol] = await Promise.all([readSymbol('SW_Push'), readSymbol('D')])
    const source = [emitStringConstant('SW_PUSH_SYMBOL', switchSymbol), emitStringConstant('DIODE_SYMBOL', diodeSymbol)].join('\n')
    return formatGeneratedFile(SYMBOL_DATA_PATH, source)
}

if (import.meta.main) {
    await Bun.write(SYMBOL_DATA_PATH, await buildSymbolData())
    process.stdout.write(`${relative(process.cwd(), SYMBOL_DATA_PATH)} 를 만들었다\n`)
}
