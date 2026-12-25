import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { FC } from 'react'
import { ProjectRow } from '@features/portfolio/project-row/project-row'
import messages from '@shared/portfolio/messages/ko.json'

const PROJECTS = [
    { slug: '01-a', category: 'Blog', title: 'A', description: '설명 A' },
    { slug: '02-b', category: 'Utils', title: 'B', description: '설명 B' },
    { slug: '03-c', category: 'Blog', title: 'C', description: '설명 C' },
]
const ROW_WIDTH = 300
const CONTENT_WIDTH = 1000
const WHEEL_DELTA = 400

const Row: FC = () => (
    <NextIntlClientProvider locale='ko' messages={messages}>
        <ProjectRow label='Toy' projects={PROJECTS} />
    </NextIntlClientProvider>
)

const readTitles = () => screen.getAllByRole('link').map((link) => link.getAttribute('aria-label'))

test('분류를 누르면 그 분류만 남고 다시 누르면 모두 보인다', () => {
    render(<Row />)
    const filter = screen.getByRole('button', { name: 'Blog' })

    fireEvent.click(filter)
    expect(readTitles()).toEqual(['A', 'C'])
    expect(filter.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('02')).toBeDefined()

    fireEvent.click(filter)
    expect(readTitles()).toEqual(['A', 'B', 'C'])
})

test('카드는 언어가 붙은 주소로 간다', () => {
    render(<Row />)

    expect(screen.getByRole('link', { name: 'A' }).getAttribute('href')).toBe('/ko/01-a')
})

test('세로 휠은 줄을 옮기고, 줄의 양 끝에서는 화면을 옮기게 둔다', () => {
    render(<Row />)
    const scroller = screen.getByRole('link', { name: 'A' }).closest('ul')
    if (!scroller) throw new Error('카드 줄이 없다')
    Object.defineProperties(scroller, { clientWidth: { value: ROW_WIDTH }, scrollWidth: { value: CONTENT_WIDTH } })
    const isTakenByRow = (init: WheelEventInit) => !fireEvent.wheel(scroller, init)

    expect(isTakenByRow({ deltaY: -WHEEL_DELTA })).toBe(false)
    expect(isTakenByRow({ deltaY: WHEEL_DELTA })).toBe(true)
    expect(scroller.scrollLeft).toBe(WHEEL_DELTA)

    scroller.scrollLeft = CONTENT_WIDTH - ROW_WIDTH
    expect(isTakenByRow({ deltaY: WHEEL_DELTA })).toBe(false)
    expect(isTakenByRow({ deltaY: -WHEEL_DELTA })).toBe(true)
    expect(isTakenByRow({ deltaX: -WHEEL_DELTA })).toBe(false)

    Object.defineProperty(scroller, 'scrollLeft', { get: () => 0, set: () => {} })
    expect(isTakenByRow({ deltaY: WHEEL_DELTA })).toBe(false)
})
