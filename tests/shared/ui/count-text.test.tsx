import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { CountText } from '@shared/ui/count-text'

const MUTED_NUMBER = '.font-mono:not(.text-foreground)'

describe('CountText', () => {
    test('천 단위를 쉼표로 나누고 이름과 단위를 앞뒤에 붙인다', () => {
        const { container } = render(<CountText label='팔로워' value={1234567} unit='명' />)

        expect(container.textContent).toBe('팔로워 1,234,567명')
    })

    test('단위는 고정폭 글꼴이 아니고 0 만 흐리다', () => {
        const { container, rerender } = render(<CountText value={3} unit='편' />)
        expect(container.querySelector('.font-mono')?.textContent).toBe('3')
        expect(container.querySelectorAll(MUTED_NUMBER)).toHaveLength(0)

        rerender(<CountText value={0} unit='편' />)
        expect(container.querySelector(MUTED_NUMBER)?.textContent).toBe('0')
    })
})
