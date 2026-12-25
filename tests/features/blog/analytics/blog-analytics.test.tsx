import { expect, mock, test } from 'bun:test'
import { render } from '@testing-library/react'
import type { FC } from 'react'

const GoogleTagManager: FC<{ gtmId: string }> = ({ gtmId }) => <i data-gtm={gtmId} />
const GoogleAnalytics: FC<{ gaId: string }> = ({ gaId }) => <i data-ga={gaId} />

mock.module('@next/third-parties/google', () => ({ GoogleTagManager, GoogleAnalytics }))

const { BlogAnalytics } = await import('@features/blog/analytics/blog-analytics')

test('켜면 태그 관리자와 방문 통계를 한 번씩 넣는다', () => {
    const { container } = render(<BlogAnalytics isEnabled />)

    expect(container.querySelectorAll('[data-gtm="GTM-TNCMGPK8"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-ga="G-ZPL25Q1YDG"]')).toHaveLength(1)
})

test('끄면 아무것도 넣지 않는다', () => {
    const { container } = render(<BlogAnalytics isEnabled={false} />)

    expect(container.childElementCount).toBe(0)
})
