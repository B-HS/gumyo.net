import { describe, expect, test } from 'bun:test'
import { DIODE_SYMBOL, SW_PUSH_SYMBOL } from '@entities/keyboard-studio/sch/symbol-data'
import { parensAreBalanced } from '@tests/support/keyboard-studio/s-expression'

describe('SW_PUSH_SYMBOL', () => {
    test('is a balanced SW_Push symbol node with two numbered pins', () => {
        expect(SW_PUSH_SYMBOL.startsWith('(symbol "SW_Push"')).toBe(true)
        expect(parensAreBalanced(SW_PUSH_SYMBOL)).toBe(true)
        expect(SW_PUSH_SYMBOL).toContain('(number "1"')
        expect(SW_PUSH_SYMBOL).toContain('(number "2"')
    })
})

describe('DIODE_SYMBOL', () => {
    test('is a balanced diode symbol node with cathode and anode pins', () => {
        expect(DIODE_SYMBOL.startsWith('(symbol "D"')).toBe(true)
        expect(parensAreBalanced(DIODE_SYMBOL)).toBe(true)
        expect(DIODE_SYMBOL).toContain('(name "K"')
        expect(DIODE_SYMBOL).toContain('(name "A"')
    })
})
