import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { RatioText } from '@shared/ui/ratio-text'

describe('RatioText', () => {
    test('빗금을 띄어 쓰고 이름과 단위를 띄어 붙인다', () => {
        const { container } = render(<RatioText label='플레이' value={1234} total={5678} unit='보면' />)

        expect(container.textContent).toBe('플레이 1,234 / 5,678 보면')
    })

    test('앞의 수만 진하고 0 이면 모두 흐리다', () => {
        const { container, rerender } = render(<RatioText value={3} total={12} />)
        expect([...container.querySelectorAll('.text-foreground')].map(({ textContent }) => textContent)).toEqual(['3'])

        rerender(<RatioText value={0} total={12} />)
        expect(container.querySelectorAll('.text-foreground')).toHaveLength(0)
    })
})
