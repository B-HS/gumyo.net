import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps, FC } from 'react'

const usePathname = mock(() => '/')

mock.module('next/navigation', () => ({ ...navigation, usePathname }))

const { SiteNav } = await import('@features/site-header/site-nav.client')

const ITEMS = [
    { href: '/article', label: '글', shouldMatchPrefix: true },
    {
        href: '/boards',
        label: '게시판',
        shouldMatchPrefix: true,
        children: [
            { href: '/boards', label: '전체' },
            { href: '/boards/free', label: '자유', shouldMatchPrefix: true },
        ],
    },
]

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const renderNav = (activePath?: string) => render(<SiteNav label='주 메뉴' items={ITEMS} activePath={activePath} linkComponent={PlainLink} />)

describe('SiteNav', () => {
    test.each([
        ['/article', 'page'],
        ['/article/1', 'true'],
        ['/articles', null],
    ])('%s 에서 글 메뉴의 aria-current 는 %p 다', (path, expected) => {
        renderNav(path)

        expect(screen.getByRole('navigation', { name: '주 메뉴' })).toBeDefined()
        expect(screen.getByRole('link', { name: '글' }).getAttribute('aria-current')).toBe(expected)
    })

    test('경로를 넘기지 않으면 지금 주소에서 사이트 폴더를 떼고 읽는다', () => {
        usePathname.mockReturnValue('/sites/blog/article')
        renderNav()

        expect(screen.getByRole('link', { name: '글' }).getAttribute('aria-current')).toBe('page')
    })

    test('하위 메뉴는 버튼으로 열고 보고 있는 항목을 알린다', async () => {
        renderNav('/boards/free/3')
        const trigger = screen.getByRole('button', { name: '게시판' })
        expect(trigger.getAttribute('aria-current')).toBe('true')

        await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
        const items = screen.getAllByRole('menuitem')

        expect(items.map((item) => [item.textContent, item.getAttribute('href'), item.getAttribute('aria-current')])).toEqual([
            ['전체', '/boards', null],
            ['자유', '/boards/free', 'true'],
        ])
    })
})
