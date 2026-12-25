import { join, relative } from 'node:path'
import {
    ENCODER_PAD_A_POSITION_MM,
    ENCODER_PAD_B_POSITION_MM,
    ENCODER_PAD_C_POSITION_MM,
    ENCODER_SWITCH_PAD_ONE_POSITION_MM,
    ENCODER_SWITCH_PAD_TWO_POSITION_MM,
    SWITCH_CENTER_HOLE_DIAMETER_MM,
    SWITCH_PIN_ONE_POSITION_MM,
    SWITCH_PIN_TWO_POSITION_MM,
} from '@entities/keyboard-studio/pcb/constants'
import { formatNumber, replaceNodes } from '@entities/keyboard-studio/kicad/s-expression'
import {
    emitStringConstant,
    emitStringRecord,
    ENTITIES_DIR,
    formatGeneratedFile,
    omitNodes,
    VENDOR_DIR,
} from '@scripts/keyboard-studio/generated-file'

type Point = { x: number; y: number }
type Pad = Point & { name: string; diameter: number }

const SWITCH_SIZES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3]
const VERTICAL_SWITCH_SIZES = SWITCH_SIZES.filter((size) => size >= 2)
const SOLDER_SIZES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.75]
const SOLDER_FIXATION_PIN_DIAMETER_MM = 1.7
const POSITION_TOLERANCE_MM = 0.001
const HOTSWAP_SOURCE_SIZE = '1.00u'
const KEY_OUTLINE_LAYER = '(layer "Dwgs.User")'

const SWITCH_MODEL_PATH = '${KIPRJMOD}/3dmodels/mx_switch.step'
const DIODE_MODEL_PATH = '${KICAD9_3DMODEL_DIR}/Diode_THT.3dshapes/D_DO-35_SOD27_P7.62mm_Horizontal.step'

const NODES_NEWER_THAN_BOARD = ['version', 'generator', 'generator_version', 'embedded_fonts', 'duplicate_pad_numbers_are_jumpers']
const COORDINATE_NODE = /\((at|start|end|center|mid|xy) (-?[\d.]+) (-?[\d.]+)/g
const BLANK_LINES = /\n(?:[ \t]*\n)+/g

export const FOOTPRINT_DATA_PATH = join(ENTITIES_DIR, 'pcb', 'footprint-data.ts')

const sizeLabel = (size: number) => `${size.toFixed(2)}u`

const isNear = (left: number, right: number) => Math.abs(left - right) < POSITION_TOLERANCE_MM

const readFootprint = async (library: string, name: string) => {
    const source = await Bun.file(join(VENDOR_DIR, 'footprints', `${library}.pretty`, `${name}.kicad_mod`)).text()
    const withoutModel = replaceNodes(source, 'model', () => '').replace(BLANK_LINES, '\n')
    return `${omitNodes(withoutModel, NODES_NEWER_THAN_BOARD).trim()}\n`
}

const appendModel = (footprint: string, path: string) =>
    [
        footprint.trimEnd().slice(0, -1).trimEnd(),
        `\t(model "${path}"`,
        '\t\t(offset',
        '\t\t\t(xyz 0 0 0)',
        '\t\t)',
        '\t\t(scale',
        '\t\t\t(xyz 1 1 1)',
        '\t\t)',
        '\t\t(rotate',
        '\t\t\t(xyz 0 0 0)',
        '\t\t)',
        '\t)',
        ')',
        '',
    ].join('\n')

const readPad = (node: string): Pad => {
    const name = /^\(pad "([^"]*)"/.exec(node)?.[1]
    const position = /\(at (-?[\d.]+) (-?[\d.]+)/.exec(node)
    const diameter = /\(size (-?[\d.]+)/.exec(node)?.[1]
    if (name === undefined || position === null || diameter === undefined) throw new Error('패드의 이름, 자리, 크기를 읽지 못했다')
    return { name, x: Number(position[1]), y: Number(position[2]), diameter: Number(diameter) }
}

const listPads = (footprint: string) => {
    const pads: Pad[] = []
    replaceNodes(footprint, 'pad', (node) => {
        pads.push(readPad(node))
        return node
    })
    return pads
}

const moveOrigin = (footprint: string, origin: Point) =>
    footprint.replace(
        COORDINATE_NODE,
        (_, keyword: string, x: string, y: string) => `(${keyword} ${formatNumber(Number(x) - origin.x)} ${formatNumber(Number(y) - origin.y)}`,
    )

const assertPadPositions = (footprint: string, positions: Record<string, Point>) => {
    const pads = listPads(footprint)
    for (const [name, position] of Object.entries(positions)) {
        const pad = pads.find((candidate) => candidate.name === name)
        if (!pad || !isNear(pad.x, position.x) || !isNear(pad.y, position.y)) throw new Error(`패드 ${name} 의 자리가 상수와 다르다`)
    }
}

const isSwitchHole = ({ x, y, diameter }: Pad) =>
    isNear(diameter, SOLDER_FIXATION_PIN_DIAMETER_MM) || (isNear(diameter, SWITCH_CENTER_HOLE_DIAMETER_MM) && isNear(x, 0) && isNear(y, 0))

const omitStabilizerHoles = (footprint: string) =>
    replaceNodes(footprint, 'pad', (node) => (node.includes('np_thru_hole') && !isSwitchHole(readPad(node)) ? '' : node)).replace(BLANK_LINES, '\n')

const readSolderSwitch = async (size: string) => {
    const footprint = await readFootprint('Button_Switch_Keyboard', `SW_Cherry_MX_${size}_PCB`)
    const [left, right, ...others] = listPads(footprint).filter(({ diameter }) => isNear(diameter, SOLDER_FIXATION_PIN_DIAMETER_MM))
    if (!left || !right || others.length > 0) throw new Error(`${size}: 고정 핀이 두 개가 아니다`)
    const centered = moveOrigin(footprint, { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 })
    assertPadPositions(centered, { '1': SWITCH_PIN_ONE_POSITION_MM, '2': SWITCH_PIN_TWO_POSITION_MM })
    return appendModel(omitStabilizerHoles(centered), SWITCH_MODEL_PATH)
}

const buildSolderSwitches = async () => {
    const vertical = await readSolderSwitch('2.00u_Vertical')
    const horizontal = await Promise.all(
        SWITCH_SIZES.map(async (size) => {
            const available = Math.max(...SOLDER_SIZES.filter((candidate) => candidate <= size))
            return [sizeLabel(size), await readSolderSwitch(sizeLabel(available))]
        }),
    )
    return Object.fromEntries([...horizontal, ...VERTICAL_SWITCH_SIZES.map((size) => [`${sizeLabel(size)}_90deg`, vertical])])
}

const resizeKeyOutline = (footprint: string, width: number, height: number) =>
    replaceNodes(footprint, 'fp_line', (node) => {
        if (!node.includes(KEY_OUTLINE_LAYER)) return node
        return node.replace(
            /\((start|end) (-?[\d.]+) (-?[\d.]+)\)/g,
            (_, keyword: string, x: string, y: string) => `(${keyword} ${formatNumber(Number(x) * width)} ${formatNumber(Number(y) * height)})`,
        )
    })

const buildHotswapSwitches = async () => {
    const source = appendModel(await readFootprint('Switch_Keyboard_Cherry_MX', `SW_Cherry_MX_PCB_${HOTSWAP_SOURCE_SIZE}`), SWITCH_MODEL_PATH)
    const resize = (label: string, width: number, height: number) => [
        label,
        resizeKeyOutline(source.replaceAll(HOTSWAP_SOURCE_SIZE, label), width, height),
    ]
    return Object.fromEntries([
        ...SWITCH_SIZES.map((size) => resize(sizeLabel(size), size, 1)),
        ...VERTICAL_SWITCH_SIZES.map((size) => resize(`${sizeLabel(size)}_90deg`, 1, size)),
    ])
}

const buildEncoder = async () => {
    const footprint = await readFootprint('Rotary_Encoder', 'RotaryEncoder_Alps_EC11E-Switch_Vertical_H20mm')
    const shaft = /\(fp_circle\s*\(center (-?[\d.]+) (-?[\d.]+)\)/.exec(footprint)
    if (!shaft) throw new Error('엔코더의 축을 찾지 못했다')
    const centered = moveOrigin(footprint, { x: Number(shaft[1]), y: Number(shaft[2]) })
    assertPadPositions(centered, {
        A: ENCODER_PAD_A_POSITION_MM,
        B: ENCODER_PAD_B_POSITION_MM,
        C: ENCODER_PAD_C_POSITION_MM,
        S1: ENCODER_SWITCH_PAD_ONE_POSITION_MM,
        S2: ENCODER_SWITCH_PAD_TWO_POSITION_MM,
    })
    return centered
}

export const buildFootprintData = async () => {
    const [hotswap, solder, diode, encoder, stabilizer] = await Promise.all([
        buildHotswapSwitches(),
        buildSolderSwitches(),
        readFootprint('Diode_THT', 'D_DO-35_SOD27_P7.62mm_Horizontal'),
        buildEncoder(),
        readFootprint('Mounting_Keyboard_Stabilizer', 'Stabilizer_Cherry_MX_2.00u'),
    ])
    const source = [
        emitStringRecord('SWITCH_FOOTPRINTS', hotswap),
        emitStringRecord('SOLDER_SWITCH_FOOTPRINTS', solder),
        emitStringConstant('DIODE_DO35_FOOTPRINT', appendModel(diode, DIODE_MODEL_PATH)),
        emitStringConstant('ENCODER_EC11_FOOTPRINT', encoder),
        emitStringConstant('STABILIZER_2U_FOOTPRINT', stabilizer),
    ].join('\n')
    return formatGeneratedFile(FOOTPRINT_DATA_PATH, source)
}

if (import.meta.main) {
    await Bun.write(FOOTPRINT_DATA_PATH, await buildFootprintData())
    process.stdout.write(`${relative(process.cwd(), FOOTPRINT_DATA_PATH)} 를 만들었다\n`)
}
