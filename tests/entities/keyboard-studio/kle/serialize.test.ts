import { describe, expect, test } from 'bun:test'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import { serializeKle, sortKleKeys } from '@entities/keyboard-studio/kle/serialize'
import { KLE_PRESETS } from '@entities/keyboard-studio/kle/presets'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { findPreset, makeKey, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

const roundTrip = (raw: unknown[]) => parseKle(serializeKle(parseKle(raw)))

const expectStableRoundTrip = (raw: unknown[]) => {
    const original = parseKle(raw)
    const cycled = roundTrip(raw)
    expect(cycled.meta).toEqual(original.meta)
    expect(sortKleKeys(cycled.keys)).toEqual(sortKleKeys(original.keys))
}

describe('serializeKle preset round-trips', () => {
    for (const preset of KLE_PRESETS) {
        test(`${preset.id} survives parse -> serialize -> parse`, () => {
            expectStableRoundTrip(preset.raw)
        })
    }
})

describe('serializeKle idempotence', () => {
    for (const preset of KLE_PRESETS) {
        test(`${preset.id} serialization is a fixed point`, () => {
            const once = serializeKle(parseKle(preset.raw))
            const twice = serializeKle(parseKle(once))
            expect(twice).toEqual(once)
        })
    }
})

describe('serializeKle targeted layouts', () => {
    test('ISO enter secondary rectangle', () => {
        expectStableRoundTrip([[{ x: 0.25, w: 1.25, h: 2, w2: 1.5, h2: 1, x2: -0.25 }, 'Enter']])
    })

    test('big-ass enter secondary rectangle', () => {
        expectStableRoundTrip([[{ w: 1.5, h: 2, w2: 2.25, h2: 1, x2: -0.75, y2: 1 }, 'Enter']])
    })

    test('alice rotation clusters', () => {
        expectStableRoundTrip(findPreset('alice').raw)
    })

    test('per-label colors', () => {
        expectStableRoundTrip([[{ t: '#ff0000\n\n\n\n\n\n\n\n\n#0000ff' }, 'A\n\n\n\n\n\n\n\nB']])
    })

    test('per-label sizes via fa', () => {
        expectStableRoundTrip([[{ fa: [5, 0, 0, 0, 0, 0, 0, 0, 2] }, 'A\n\n\n\n\n\n\n\nB']])
    })

    test('secondary label size via f2', () => {
        expectStableRoundTrip([[{ f: 3, f2: 6 }, 'A\nB']])
    })

    test('non-default default font size via f', () => {
        expectStableRoundTrip([[{ f: 9 }, 'Big']])
    })

    for (const align of [0, 1, 2, 3, 4, 5, 6, 7]) {
        test(`alignment flag a=${align}`, () => {
            expectStableRoundTrip([[{ a: align }, 'A\nB\nC\nD\nE\nF\nG\nH\nI\nJ\nK\nL']])
        })
    }

    test('decal / ghost / stepped / nub / profile / switch fields', () => {
        expectStableRoundTrip([
            [{ d: true }, 'Decal'],
            [{ g: true }, 'Ghost'],
            [{ l: true, w: 1.25, w2: 1.5, x2: -0.25 }, 'Stepped'],
            [{ n: true }, 'Nub'],
            [{ p: 'SA-R3' }, 'Profile'],
            [{ sm: 'cherry', sb: 'gateron', st: 'brown' }, 'Switch'],
        ])
    })

    test('rotary encoder switch mount round-trips', () => {
        expectStableRoundTrip([[{ sm: 'rot_ec11' }, 'Enc']])
    })

    test('custom cap colors carry through', () => {
        expectStableRoundTrip([[{ c: '#ff8800' }, 'Orange', { c: '#00aa55' }, 'Green', 'Default']])
    })

    test('metadata fields survive', () => {
        expectStableRoundTrip([
            { name: 'Test', author: 'me', backcolor: '#222222', notes: 'hello', switchMount: 'plate', switchBrand: 'cherry', switchType: 'mx' },
            ['A', 'B'],
        ])
    })
})

describe('serializeKle manufacturing rotation', () => {
    for (const angle of [0, 90, 180, 270]) {
        test(`switch rotation ${angle} round-trips`, () => {
            expectStableRoundTrip([[{ _r: angle }, 'A']])
        })
        test(`stabilizer rotation ${angle} round-trips`, () => {
            expectStableRoundTrip([[{ _rs: angle }, 'A']])
        })
    }

    test('mixed per-key rotations round-trip', () => {
        expectStableRoundTrip([[{ _r: 90, _rs: 180 }, 'A', { _r: 270 }, 'B', 'C']])
    })

    test('explicit-zero reset round-trips', () => {
        expectStableRoundTrip([[{ _r: 180 }, 'A', { _r: 0 }, 'B', 'C']])
    })

    test('emits _r once while the running value is unchanged', () => {
        const serialized = JSON.stringify(serializeKle(parseKle([[{ _r: 90 }, 'A', 'B']])))
        expect(serialized.split('"_r"').length - 1).toBe(1)
    })

    test('re-emits _r to reset a later key back to zero', () => {
        const serialized = JSON.stringify(serializeKle(parseKle([[{ _r: 90 }, 'A', { _r: 0 }, 'B']])))
        expect(serialized.split('"_r"').length - 1).toBe(2)
    })
})

describe('serializeKle handles mutated keys', () => {
    const mutate = (keyboard: KleKeyboard, index: number, patch: Partial<KleKeyboard['keys'][number]>) => {
        const next: KleKeyboard = {
            meta: keyboard.meta,
            keys: keyboard.keys.map((key) => ({
                ...key,
                labels: [...key.labels],
                textColor: [...key.textColor],
                textSize: [...key.textSize],
                defaults: { ...key.defaults },
            })),
        }
        next.keys[index] = { ...next.keys[index], ...patch }
        return next
    }

    test('changed legend, width and color round-trip', () => {
        const base = parseKle(KLE_PRESETS[0].raw)
        const labels = [...base.keys[0].labels]
        labels[0] = 'MUT'
        const mutated = mutate(base, 0, { labels, width: 2, width2: 2, color: '#123456' })
        const cycled = parseKle(serializeKle(mutated))
        expect(sortKleKeys(cycled.keys)).toEqual(sortKleKeys(mutated.keys))
    })

    test('cleared legend round-trips', () => {
        const base = parseKle(KLE_PRESETS[4].raw)
        const cleared = mutate(base, 3, { labels: new Array(12).fill(null), textColor: new Array(12).fill(null), textSize: new Array(12).fill(null) })
        const cycled = parseKle(serializeKle(cleared))
        expect(sortKleKeys(cycled.keys)).toEqual(sortKleKeys(cleared.keys))
    })
})

describe('serializeKle text stability', () => {
    const expectedDigests: Record<string, string> = {
        'ansi-60': '031a1fcac65273a8a03f4ec07e88bfb334930acf2cf454451a6abee03e750a53',
        'iso-60': '76bf917120de608e9d8b069c7a7ad6fb978178085cb99355b21bfac727ea3183',
        'ansi-tkl': '9f9a0ea572a799bd54f2a6cda17afad38d2ac880367df4f2f786ac3a465d2948',
        'ansi-104': 'ba5faa4c59c757ee79d9a897601436827ff1a9d9acc5e8fc471596752f89fb0d',
        'ortho-40': '639bf2e8262346ae1d0326a0b1e60b54a200317fa1e9047d13340092c089bceb',
        'alice': '7cce62aaeb85cc6696d45ab72cdc9f731d2d7f7e951b94c979e4f2eb20fcab9c',
    }

    for (const preset of KLE_PRESETS) {
        test(`${preset.id} keeps the text of the previous app`, () => {
            const text = JSON.stringify(serializeKle(parseKle(preset.raw)))
            expect(new Bun.CryptoHasher('sha256').update(text).digest('hex')).toBe(expectedDigests[preset.id])
        })
    }
})

describe('serializeKle coordinate rounding', () => {
    const noisy = 0.1 + 0.1 + 0.1

    test('writes at most six decimals', () => {
        const key = makeKey({ x: noisy, y: noisy, width: 1 + noisy, width2: 1 + noisy, rotationX: noisy, rotationY: noisy, rotationAngle: 15 })
        const text = JSON.stringify(serializeKle(makeKeyboard([key, { ...key, x: key.x + key.width }, { ...key, y: key.y + 1.1 }])))
        expect(text).not.toMatch(/\d\.\d{7,}/)
        expect(text).toContain('0.3')
    })

    test('keeps keys whose rows differ only by float noise in one ordered row', () => {
        const rows = serializeKle(makeKeyboard([makeKey({ x: 1, y: 0.3, labels: ['B'] }), makeKey({ x: 0, y: noisy, labels: ['A'] })]))
        expect(rows).toEqual([[{ y: 0.3 }, 'A', 'B']])
    })
})
