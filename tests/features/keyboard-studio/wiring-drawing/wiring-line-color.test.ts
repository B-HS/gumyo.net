import { expect, test } from 'bun:test'
import { getColumnLineColor, getRowLineColor } from '@features/keyboard-studio/wiring-drawing/wiring-line-color'

test('선의 색은 테마의 색을 전경색과 섞고 고정된 hsl 을 쓰지 않는다', () => {
    expect(getRowLineColor(0, 5)).toBe('color-mix(in oklab, var(--sp-signal) 100%, var(--sp-foreground))')
    expect(getRowLineColor(4, 5)).toBe('color-mix(in oklab, var(--sp-signal) 60%, var(--sp-foreground))')
    expect(getColumnLineColor(0, 1)).toBe('color-mix(in oklab, var(--sp-info) 100%, var(--sp-foreground))')
})

test('열 14개의 색이 모두 다르다', () => {
    const colors = Array.from({ length: 14 }, (_, index) => getColumnLineColor(index, 14))

    expect(new Set(colors).size).toBe(14)
})
