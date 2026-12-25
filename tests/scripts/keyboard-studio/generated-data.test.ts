import { expect, test } from 'bun:test'
import { buildFootprintData, FOOTPRINT_DATA_PATH } from '@scripts/keyboard-studio/build-footprints'
import { buildSymbolData, SYMBOL_DATA_PATH } from '@scripts/keyboard-studio/build-symbols'

test('footprint-data.ts 는 원본에서 만든 결과와 같다', async () => {
    expect((await buildFootprintData()) === (await Bun.file(FOOTPRINT_DATA_PATH).text())).toBe(true)
})

test('symbol-data.ts 는 원본에서 만든 결과와 같다', async () => {
    expect((await buildSymbolData()) === (await Bun.file(SYMBOL_DATA_PATH).text())).toBe(true)
})
