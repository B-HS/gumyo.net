import { describe, expect, test } from 'bun:test'
import { scaleColor } from '@features/keyboard-studio/keyboard/cap-colors'

describe('scaleColor', () => {
    test('darkens and lightens each channel', () => {
        expect(scaleColor('#c86432', 0.5)).toBe('#643219')
        expect(scaleColor('#c86432', 1.2)).toBe('#f0783c')
    })

    test('limits channels to the hex range', () => {
        expect(scaleColor('#ff8000', 2)).toBe('#ffff00')
    })

    test('reads shorthand and upper case colors', () => {
        expect(scaleColor(' #ABC ', 1)).toBe('#aabbcc')
    })

    test('keeps values that are not hex colors', () => {
        expect(scaleColor('rebeccapurple', 0.5)).toBe('rebeccapurple')
    })
})
