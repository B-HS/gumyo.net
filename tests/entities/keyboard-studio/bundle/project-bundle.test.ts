import { expect, test } from 'bun:test'
import { createProjectBundle } from '@entities/keyboard-studio/bundle/project-bundle'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import { findPreset } from '@tests/support/keyboard-studio/keyboard'

const STL_HEADER_BYTES = 84
const STL_TRIANGLE_BYTES = 50

test('파일 열 개를 정해진 이름과 차례로 만들고 STL 의 조각을 모두 잇는다', () => {
    const entries = createProjectBundle(parseKle(findPreset('ansi-60').raw))
    const stl = entries[1].data

    expect(entries.map(({ name }) => name)).toEqual([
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
    ])
    expect(entries.every(({ data }) => data.length > 0)).toBe(true)
    if (typeof stl === 'string') throw new Error('plate.stl must be binary')
    const triangleCount = new DataView(stl.buffer).getUint32(STL_HEADER_BYTES - 4, true)
    expect(triangleCount).toBeGreaterThan(0)
    expect(stl.length).toBe(STL_HEADER_BYTES + triangleCount * STL_TRIANGLE_BYTES)
})
