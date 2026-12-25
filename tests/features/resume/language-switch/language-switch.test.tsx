import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LanguageSwitch } from '@features/resume/language-switch/language-switch'

describe('LanguageSwitch', () => {
    test.each([
        ['ko', '/ko'],
        ['en', '/en'],
        ['jp', '/jp'],
    ] as const)('%s 화면은 KO, JP, EN 순서로 보이고 지금 언어만 표시한다', (lang, currentPath) => {
        render(<LanguageSwitch lang={lang} label='이력서 언어' />)
        const links = screen.getAllByRole('link')

        expect(
            links.map((link) => [link.textContent, link.getAttribute('aria-label'), link.getAttribute('href'), link.getAttribute('hreflang')]),
        ).toEqual([
            ['KO', 'KO, 한국어', '/ko', 'ko'],
            ['JP', 'JP, 日本語', '/jp', 'ja'],
            ['EN', 'EN, English', '/en', 'en'],
        ])
        expect(links.filter((link) => link.getAttribute('aria-current') === 'page').map((link) => link.getAttribute('href'))).toEqual([currentPath])
    })

    test('묶음에 이름이 있고 인쇄에는 나오지 않는다', () => {
        render(<LanguageSwitch lang='ko' label='이력서 언어' />)

        expect(screen.getByRole('group', { name: '이력서 언어' }).classList.contains('print:hidden')).toBe(true)
    })
})
