import { expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession: async () => ({ data: null, error: null }) } }))

const home = await import('@app/sites/calendar/(marketing)/page')
const about = await import('@app/sites/calendar/(marketing)/about/page')

const SITE_ORIGIN = 'https://calendar.gumyo.net'

const renderPage = (Page: FC) => render(<Page />, { wrapper: createQueryWrapper(new QueryClient()) })
const readHeadings = () => screen.getAllByRole('heading').map(({ tagName, textContent }) => [tagName, textContent])
const readLinks = () => screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])

test('첫 화면은 소개와 주요 기능만 있고 시작 유도 구역이 없다', () => {
    const { container } = renderPage(home.default)

    expect(readHeadings()).toEqual([
        ['H1', '당신의 시간을 깔끔하게'],
        ['H2', '주요 기능'],
        ['H3', '드래그 & 드롭'],
        ['H3', 'CalDAV 지원'],
        ['H3', 'ICS 내보내기'],
    ])
    expect(screen.getByText('CalDAV · ICS · 오픈 스탠다드')).toBeTruthy()
    expect(readLinks()).toEqual([
        ['무료로 시작', '/login'],
        ['더 알아보기', '/about'],
    ])
    expect(container.querySelector('[data-slot="landing-cta"]')).toBeNull()
})

test('소개 화면은 설명 세 칸과 시작 버튼 하나가 있다', () => {
    renderPage(about.default)

    expect(readHeadings()).toEqual([
        ['H1', '오픈 스탠다드 위에 세워진 캘린더'],
        ['H2', 'CalDAV 동기화'],
        ['H2', 'ICS 구독'],
        ['H2', '직관적인 인터페이스'],
        ['H2', '시작해보세요'],
    ])
    expect(readLinks()).toEqual([['무료로 시작', '/login']])
})

test.each([
    { metadata: home.metadata, url: SITE_ORIGIN, title: 'BCalendar' },
    { metadata: about.metadata, url: `${SITE_ORIGIN}/about`, title: '소개' },
])('$url 이 자기 주소와 공유 그림을 가진다', ({ metadata, url, title }) => {
    expect(metadata.alternates.canonical).toBe(url)
    expect(metadata.openGraph).toMatchObject({ url, title, images: [{ url: '/og', width: 1200, height: 630 }] })
    expect(metadata.twitter.card).toBe('summary_large_image')
})
