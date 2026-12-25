import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { Button } from '@sharpening/core/components/button'
import { ExternalAnchor } from '@shared/ui/external-anchor'

const HREF = 'https://example.com/store'
const HINT = '(새 탭에서 열림)'

describe('ExternalAnchor', () => {
    test('새 탭으로 열고 안내는 화면 낭독기에만 준다', () => {
        const { getByRole, getByText } = render(
            <ExternalAnchor href={HREF} newTabHint={HINT}>
                스토어
            </ExternalAnchor>,
        )
        const link = getByRole('link')

        expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')]).toEqual([HREF, '_blank', 'noopener noreferrer'])
        expect(getByText(HINT).className).toBe('sr-only print:hidden')
        expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    })

    test('Button 의 asChild 안에서 버튼의 모양과 속성을 링크가 받는다', () => {
        const { getByRole } = render(
            <Button asChild size='sm' aria-describedby='store-note'>
                <ExternalAnchor href={HREF} newTabHint={HINT}>
                    스토어
                </ExternalAnchor>
            </Button>,
        )
        const link = getByRole('link')

        expect([link.dataset.slot, link.dataset.size, link.getAttribute('aria-describedby')]).toEqual(['button', 'sm', 'store-note'])
        expect(link.classList.contains('h-7')).toBe(true)
    })
})
