import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { serializeKle } from '@entities/keyboard-studio/kle/serialize'
import { buildKeyboardSummary, renderKeyboardSummaryText } from '@entities/keyboard-studio/kle/summary'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { generateKicadPcb } from '@entities/keyboard-studio/pcb/generate-kicad'
import { DEFAULT_PCB_OPTIONS } from '@entities/keyboard-studio/pcb/types'
import { buildWiringDiagram, wiringDiagramToSvg } from '@entities/keyboard-studio/pcb/wiring-diagram'
import { plateToDxf } from '@entities/keyboard-studio/plate/export-dxf'
import { plateToJscadScript } from '@entities/keyboard-studio/plate/export-jscad'
import { plateToStl } from '@entities/keyboard-studio/plate/export-stl'
import { plateToSvg } from '@entities/keyboard-studio/plate/export-svg'
import { buildPlate } from '@entities/keyboard-studio/plate/generate'
import { concatBuffers } from '@entities/keyboard-studio/plate/to-mesh'
import { DEFAULT_PLATE_OPTIONS } from '@entities/keyboard-studio/plate/types'
import { generateKicadPro, generateKicadSch } from '@entities/keyboard-studio/sch/generate-kicad-sch'

const KICAD_PROJECT_NAME = 'keyboard'

export const PROJECT_BUNDLE_FILE_NAMES = [
    'layout.json',
    'plate.stl',
    'plate.dxf',
    'plate.svg',
    'plate.jscad',
    'keyboard.kicad_pcb',
    'keyboard.kicad_sch',
    'keyboard.kicad_pro',
    'wiring-diagram.svg',
    'summary.txt',
] as const

type ProjectBundleFileName = (typeof PROJECT_BUNDLE_FILE_NAMES)[number]
type ProjectBundleFile = { name: ProjectBundleFileName; data: Uint8Array<ArrayBuffer> | string }

export const createProjectBundle = (keyboard: KleKeyboard): ProjectBundleFile[] => {
    const plate = buildPlate(keyboard.keys, DEFAULT_PLATE_OPTIONS)
    const dataByName: Record<ProjectBundleFileName, ProjectBundleFile['data']> = {
        'layout.json': formatKleJson(serializeKle(keyboard)),
        'plate.stl': new Uint8Array(concatBuffers(plateToStl(plate, DEFAULT_PLATE_OPTIONS.thickness))),
        'plate.dxf': plateToDxf(plate),
        'plate.svg': plateToSvg(plate),
        'plate.jscad': plateToJscadScript(plate, DEFAULT_PLATE_OPTIONS.thickness),
        'keyboard.kicad_pcb': generateKicadPcb(keyboard, DEFAULT_PCB_OPTIONS),
        'keyboard.kicad_sch': generateKicadSch(keyboard),
        'keyboard.kicad_pro': generateKicadPro(KICAD_PROJECT_NAME),
        'wiring-diagram.svg': wiringDiagramToSvg(buildWiringDiagram(keyboard)),
        'summary.txt': renderKeyboardSummaryText(buildKeyboardSummary(keyboard)),
    }

    return PROJECT_BUNDLE_FILE_NAMES.map((name) => ({ name, data: dataByName[name] }))
}
