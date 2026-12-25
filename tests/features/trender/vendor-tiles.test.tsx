import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { VendorTiles } from '@features/trender/vendor-tiles/vendor-tiles'

test('기업 다섯 곳을 정해진 순서로 보이고 응답에 없는 기업은 0 으로 채운다', () => {
    const { container } = render(
        <VendorTiles
            vendorCounts={[
                { vendor: 'google', count: 1234 },
                { vendor: 'openai', count: 3 },
            ]}
        />,
    )
    const values = [...container.querySelectorAll('dd')]

    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['OpenAI', '/vendor/openai'],
        ['Anthropic', '/vendor/anthropic'],
        ['Google', '/vendor/google'],
        ['Naver', '/vendor/naver'],
        ['Kakao', '/vendor/kakao'],
    ])
    expect(values.map((value) => value.textContent)).toEqual(['3', '0', '1,234', '0', '0'])
    expect(values.map((value) => value.classList.contains('text-muted-foreground'))).toEqual([false, true, false, true, true])
})
