import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { PercentText } from '@shared/ui/percent-text'

describe('PercentText', () => {
    test.each([
        { value: 42.4, total: undefined, text: '42%' },
        { value: 3, total: 7, text: '43%' },
        { value: 0, total: 0, text: '0%' },
    ])('$value / $total 은 $text 다', ({ value, total, text }) => {
        const { container } = render(<PercentText value={value} total={total} />)

        expect(container.textContent).toBe(text)
    })
})
