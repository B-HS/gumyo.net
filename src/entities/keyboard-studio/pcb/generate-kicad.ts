import { createUuidFactory, escapeString, findMatchingParen, formatNumber, replaceNodes } from '@entities/keyboard-studio/kicad/s-expression'
import { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { DIODE_PAD_HEIGHT_MM, DIODE_PAD_OFFSET_MM, DIODE_PAD_WIDTH_MM, STAB_BASE_OFFSET_MM } from '@entities/keyboard-studio/pcb/constants'
import {
    DIODE_DO35_FOOTPRINT,
    ENCODER_EC11_FOOTPRINT,
    SOLDER_SWITCH_FOOTPRINTS,
    STABILIZER_2U_FOOTPRINT,
    SWITCH_FOOTPRINTS,
} from '@entities/keyboard-studio/pcb/footprint-data'
import { computePcbLayout } from '@entities/keyboard-studio/pcb/layout'
import { PcbOptions, SwitchNetAssignment } from '@entities/keyboard-studio/pcb/types'

const KICAD_FILE_VERSION = 20240108
const KICAD_GENERATOR_VERSION = '8.0'
const BOARD_THICKNESS_MM = 1.6
const SILK_LINE_WIDTH_MM = 0.12
const SILK_TEXT_SIZE_MM = 1
const SILK_TEXT_THICKNESS_MM = 0.15

const DIODE_VALUE = '1N4148'

const formatAngleSuffix = (angle: number) => (angle !== 0 ? ` ${formatNumber(angle)}` : '')

const readPadName = (padNode: string) => {
    let index = '(pad'.length
    while (index < padNode.length && /\s/.test(padNode[index])) index++
    if (padNode[index] === '"') {
        let cursor = index + 1
        let name = ''
        while (cursor < padNode.length) {
            const character = padNode[cursor]
            if (character === '\\') {
                name += padNode[cursor + 1]
                cursor += 2
                continue
            }
            if (character === '"') break
            name += character
            cursor++
        }
        return name
    }
    let cursor = index
    let name = ''
    while (cursor < padNode.length && !/[\s()]/.test(padNode[cursor])) {
        name += padNode[cursor]
        cursor++
    }
    return name
}

const bakePadAngle = (padNode: string, angle: number) => {
    const atIndex = padNode.indexOf('(at ')
    if (atIndex === -1) return padNode
    const atClose = findMatchingParen(padNode, atIndex)
    const inner = padNode.slice(atIndex + '(at '.length, atClose).trim()
    return `${padNode.slice(0, atIndex)}(at ${inner} ${formatNumber(angle)})${padNode.slice(atClose + 1)}`
}

const injectPadNet = (padNode: string, netIndex: number, netName: string) => {
    const netClause = ` (net ${netIndex} "${escapeString(netName)}")`
    const layersIndex = padNode.indexOf('(layers')
    if (layersIndex === -1) {
        const closeIndex = padNode.lastIndexOf(')')
        return `${padNode.slice(0, closeIndex)}${netClause}${padNode.slice(closeIndex)}`
    }
    const layersClose = findMatchingParen(padNode, layersIndex)
    return `${padNode.slice(0, layersClose + 1)}${netClause}${padNode.slice(layersClose + 1)}`
}

const transformPads = (source: string, angle: number, padNets: Record<string, { net: number; name: string }>) =>
    replaceNodes(source, 'pad', (node) => {
        const padNode = angle === 0 ? node : bakePadAngle(node, angle)
        const net = padNets[readPadName(padNode)]
        return net ? injectPadNet(padNode, net.net, net.name) : padNode
    })

const MIRRORED_JUSTIFY = '(justify mirror)'

const applyBackLayer = (source: string) =>
    replaceNodes(source.replaceAll('"F.', '"B.'), 'effects', (node) => `${node.slice(0, -1).trimEnd()} ${MIRRORED_JUSTIFY})`)

type InstantiateOptions = {
    at: { x: number; y: number; angle: number }
    reference?: string
    value?: string
    backLayer?: boolean
    padNets?: Record<string, { net: number; name: string }>
    nextUuid: () => string
}

const instantiateFootprint = (source: string, options: InstantiateOptions) => {
    let out = options.backLayer ? applyBackLayer(source) : source
    out = transformPads(out, options.at.angle, options.padNets ?? {})
    out = out.replaceAll(/\(uuid "[^"]*"\)/g, () => `(uuid "${options.nextUuid()}")`)
    const layerToken = options.backLayer ? '(layer "B.Cu")' : '(layer "F.Cu")'
    const placement = `\n\t\t(at ${formatNumber(options.at.x)} ${formatNumber(options.at.y)}${formatAngleSuffix(options.at.angle)})\n\t\t(uuid "${options.nextUuid()}")`
    out = out.replace(layerToken, `${layerToken}${placement}`)
    if (options.reference !== undefined) {
        const reference = escapeString(options.reference)
        out = out.replace(/\(property "Reference" "[^"]*"/, () => `(property "Reference" "${reference}"`)
    }
    if (options.value !== undefined) {
        const value = escapeString(options.value)
        out = out.replace(/\(property "Value" "[^"]*"/, () => `(property "Value" "${value}"`)
    }
    return out
        .split('\n')
        .map((line) => `\t${line}`)
        .join('\n')
        .trimEnd()
}

const FALLBACK_SWITCH_SIZE = '1.00u'

const resolveSwitchSource = (record: Record<string, string>, footprintKey: string) => record[footprintKey] ?? record[FALLBACK_SWITCH_SIZE]

const remapStabOffset = (source: string, offset: number) =>
    replaceNodes(source, 'pad', (node) =>
        node.replace(/\(at (-?[\d.]+) /, (position, x: string) =>
            Math.abs(Math.abs(Number(x)) - STAB_BASE_OFFSET_MM) < 0.0001 ? `(at ${formatNumber(Math.sign(Number(x)) * offset)} ` : position,
        ),
    )

const deriveStabFootprint = (sizeLabel: string, offset: number, base: boolean) => {
    if (base) return STABILIZER_2U_FOOTPRINT
    const renamed = STABILIZER_2U_FOOTPRINT.replace(/^\(footprint "[^"]*"/, `(footprint "Stabilizer_Cherry_MX_${sizeLabel}"`)
    return remapStabOffset(renamed, offset)
}

const buildTextProperty = (name: string, value: string, angle: number, layer: string, uuid: string, isMirrored: boolean) =>
    `\t\t(property "${name}" "${escapeString(value)}" (at 0 0${formatAngleSuffix(angle)}) (layer "${layer}") (uuid "${uuid}") (effects (font (size ${formatNumber(SILK_TEXT_SIZE_MM)} ${formatNumber(SILK_TEXT_SIZE_MM)}) (thickness ${formatNumber(SILK_TEXT_THICKNESS_MM)}))${isMirrored ? ` ${MIRRORED_JUSTIFY}` : ''}))`

const buildSurfacePad = (name: string, offsetX: number, layers: string[], netIndex: number, netName: string, uuid: string) => {
    const layerList = layers.map((layer) => `"${layer}"`).join(' ')
    return `\t\t(pad "${name}" smd rect (at ${formatNumber(offsetX)} 0) (size ${formatNumber(DIODE_PAD_WIDTH_MM)} ${formatNumber(DIODE_PAD_HEIGHT_MM)}) (layers ${layerList}) (net ${netIndex} "${escapeString(netName)}") (uuid "${uuid}"))`
}

const DIODE_CATHODE_MARK_OFFSET_MM = 2.2
const DIODE_CATHODE_MARK_HALF_HEIGHT_MM = 0.6

const buildCathodeMark = (layer: string, uuid: string) =>
    `\t\t(fp_line (start ${formatNumber(-DIODE_CATHODE_MARK_OFFSET_MM)} ${formatNumber(-DIODE_CATHODE_MARK_HALF_HEIGHT_MM)}) (end ${formatNumber(-DIODE_CATHODE_MARK_OFFSET_MM)} ${formatNumber(DIODE_CATHODE_MARK_HALF_HEIGHT_MM)}) (stroke (width ${formatNumber(SILK_LINE_WIDTH_MM)}) (type solid)) (layer "${layer}") (uuid "${uuid}"))`

const buildSod123Diode = (
    diodeCenter: { x: number; y: number },
    angle: number,
    reference: string,
    switchNet: SwitchNetAssignment,
    nets: string[],
    diodesOnBack: boolean,
    nextUuid: () => string,
) => {
    const copperLayer = diodesOnBack ? 'B.Cu' : 'F.Cu'
    const pasteLayer = diodesOnBack ? 'B.Paste' : 'F.Paste'
    const maskLayer = diodesOnBack ? 'B.Mask' : 'F.Mask'
    const silkLayer = diodesOnBack ? 'B.SilkS' : 'F.SilkS'
    const fabLayer = diodesOnBack ? 'B.Fab' : 'F.Fab'
    const surfaceLayers = [copperLayer, pasteLayer, maskLayer]
    return [
        '\t(footprint "keebforge:D_SOD-123"',
        `\t\t(layer "${copperLayer}")`,
        `\t\t(uuid "${nextUuid()}")`,
        `\t\t(at ${formatNumber(diodeCenter.x)} ${formatNumber(diodeCenter.y)}${formatAngleSuffix(angle)})`,
        '\t\t(attr smd)',
        buildTextProperty('Reference', reference, angle, silkLayer, nextUuid(), diodesOnBack),
        buildTextProperty('Value', DIODE_VALUE, angle, fabLayer, nextUuid(), diodesOnBack),
        buildCathodeMark(silkLayer, nextUuid()),
        buildSurfacePad('1', -DIODE_PAD_OFFSET_MM, surfaceLayers, switchNet.rowNet, nets[switchNet.rowNet], nextUuid()),
        buildSurfacePad('2', DIODE_PAD_OFFSET_MM, surfaceLayers, switchNet.junctionNet, nets[switchNet.junctionNet], nextUuid()),
        '\t)',
    ].join('\n')
}

const buildLayerTable = () =>
    [
        '\t(layers',
        '\t\t(0 "F.Cu" signal)',
        '\t\t(31 "B.Cu" signal)',
        '\t\t(32 "B.Adhes" user "B.Adhesive")',
        '\t\t(33 "F.Adhes" user "F.Adhesive")',
        '\t\t(34 "B.Paste" user)',
        '\t\t(35 "F.Paste" user)',
        '\t\t(36 "B.SilkS" user "B.Silkscreen")',
        '\t\t(37 "F.SilkS" user "F.Silkscreen")',
        '\t\t(38 "B.Mask" user)',
        '\t\t(39 "F.Mask" user)',
        '\t\t(40 "Dwgs.User" user "User.Drawings")',
        '\t\t(41 "Cmts.User" user "User.Comments")',
        '\t\t(42 "Eco1.User" user "User.Eco1")',
        '\t\t(43 "Eco2.User" user "User.Eco2")',
        '\t\t(44 "Edge.Cuts" user)',
        '\t\t(45 "Margin" user)',
        '\t\t(46 "B.CrtYd" user "B.Courtyard")',
        '\t\t(47 "F.CrtYd" user "F.Courtyard")',
        '\t\t(48 "B.Fab" user)',
        '\t\t(49 "F.Fab" user)',
        '\t)',
    ].join('\n')

export const generateKicadPcb = (keyboard: KleKeyboard, options: PcbOptions) => {
    const nextUuid = createUuidFactory()
    const layout = computePcbLayout(keyboard, options)
    const { netlist, switches, diodes, stabilizers } = layout
    const nets = netlist.nets
    const switchRecord = options.switchMount === 'hotswap' ? SWITCH_FOOTPRINTS : SOLDER_SWITCH_FOOTPRINTS

    const netDeclarations = nets.map((name, index) => `\t(net ${index} "${escapeString(name)}")`).join('\n')

    const footprintBlocks: string[] = []

    switches.forEach((item, ordinal) => {
        const encoderNet = netlist.encoderNets[ordinal]
        if (item.isEncoder && encoderNet) {
            footprintBlocks.push(
                instantiateFootprint(ENCODER_EC11_FOOTPRINT, {
                    at: { x: item.center.x, y: item.center.y, angle: item.angle },
                    reference: item.reference,
                    value: item.value,
                    padNets: {
                        S1: { net: item.colNet, name: nets[item.colNet] },
                        S2: { net: item.junctionNet, name: nets[item.junctionNet] },
                        A: { net: encoderNet.aNet, name: nets[encoderNet.aNet] },
                        B: { net: encoderNet.bNet, name: nets[encoderNet.bNet] },
                        C: { net: encoderNet.gndNet, name: nets[encoderNet.gndNet] },
                    },
                    nextUuid,
                }),
            )
        } else {
            const switchSource = resolveSwitchSource(switchRecord, item.footprintKey)
            footprintBlocks.push(
                instantiateFootprint(switchSource, {
                    at: { x: item.center.x, y: item.center.y, angle: item.angle },
                    reference: item.reference,
                    value: item.value,
                    padNets: {
                        '1': { net: item.colNet, name: nets[item.colNet] },
                        '2': { net: item.junctionNet, name: nets[item.junctionNet] },
                    },
                    nextUuid,
                }),
            )
        }

        if (options.diode === 'do-35') {
            const diode = diodes[ordinal]
            footprintBlocks.push(
                instantiateFootprint(DIODE_DO35_FOOTPRINT, {
                    at: { x: diode.origin.x, y: diode.origin.y, angle: diode.angle },
                    reference: diode.reference,
                    value: DIODE_VALUE,
                    backLayer: options.diodesOnBack,
                    padNets: {
                        '1': { net: diode.rowNet, name: nets[diode.rowNet] },
                        '2': { net: diode.junctionNet, name: nets[diode.junctionNet] },
                    },
                    nextUuid,
                }),
            )
        } else {
            const diode = diodes[ordinal]
            footprintBlocks.push(
                buildSod123Diode(diode.center, diode.angle, `D${ordinal + 1}`, netlist.switchNets[ordinal], nets, options.diodesOnBack, nextUuid),
            )
        }
    })

    stabilizers.forEach((stab, index) => {
        const source = deriveStabFootprint(stab.sizeLabel, stab.offset, stab.base)
        footprintBlocks.push(
            instantiateFootprint(source, {
                at: { x: stab.center.x, y: stab.center.y, angle: stab.angle },
                reference: `ST${index + 1}`,
                nextUuid,
            }),
        )
    })

    return [
        '(kicad_pcb',
        `\t(version ${KICAD_FILE_VERSION})`,
        '\t(generator "keebforge")',
        `\t(generator_version "${KICAD_GENERATOR_VERSION}")`,
        '\t(general',
        `\t\t(thickness ${formatNumber(BOARD_THICKNESS_MM)})`,
        '\t)',
        '\t(paper "A4")',
        buildLayerTable(),
        '\t(setup',
        '\t\t(pad_to_mask_clearance 0)',
        '\t)',
        netDeclarations,
        ...footprintBlocks,
        ')',
    ].join('\n')
}
