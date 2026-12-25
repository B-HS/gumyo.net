import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'

const usePathname = mock(() => '/')

mock.module('next/navigation', () => ({ ...navigation, usePathname }))

const { VendorNav } = await import('@widgets/trender/vendor-nav/vendor-nav.client')

const LINKS = [
    ['일일 리포트', '/vendor/report/daily'],
    ['주간 리포트', '/vendor/report/weekly'],
    ['OpenAI', '/vendor/openai'],
    ['Anthropic', '/vendor/anthropic'],
    ['Google', '/vendor/google'],
    ['Naver', '/vendor/naver'],
    ['Kakao', '/vendor/kakao'],
]

const readCurrent = () =>
    screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page')
        .map(({ textContent }) => textContent)

afterEach(cleanup)

test('리포트 두 개와 기업 다섯 개로 간다', () => {
    render(<VendorNav />)

    expect(screen.getByRole('navigation', { name: '기업' })).toBeDefined()
    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual(LINKS)
})

test.each([
    ['/vendor/google', ['Google']],
    ['/sites/trender/vendor/google', ['Google']],
    ['/vendor/report/weekly', ['주간 리포트']],
    ['/article', []],
])('%s 에서 켜진 칸은 %p 다', (pathname, current) => {
    usePathname.mockReturnValue(pathname)
    render(<VendorNav />)

    expect(readCurrent()).toEqual(current)
})
