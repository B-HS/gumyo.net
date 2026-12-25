import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { CharacterCount } from '@shared/ui/character-count'

const MAX_LENGTH = 2000

describe('CharacterCount', () => {
    test.each([
        { length: 0, isForeground: false, isDestructive: false },
        { length: 1, isForeground: true, isDestructive: false },
        { length: MAX_LENGTH, isForeground: true, isDestructive: false },
        { length: MAX_LENGTH + 1, isForeground: false, isDestructive: true },
    ])('$length 자의 색', ({ length, isForeground, isDestructive }) => {
        const { container, getByText } = render(<CharacterCount length={length} maxLength={MAX_LENGTH} />)
        const { classList } = getByText(String(length))

        expect(container.textContent).toBe(`${length} / 2000`)
        expect([classList.contains('text-foreground'), classList.contains('text-destructive')]).toEqual([isForeground, isDestructive])
    })

    test('이름은 화면 낭독기에만 준다', () => {
        const { getByText } = render(<CharacterCount label='글자 수' length={3} maxLength={MAX_LENGTH} />)

        expect(getByText('글자 수').className).toBe('sr-only')
    })
})
