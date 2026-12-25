import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { BarLinkGroup } from '@shared/ui/bar-link-group'

const ITEMS = [
    { value: 'posts', label: '글', href: '?tab=posts', count: 3 },
    { value: 'trips', label: '공개 트립', href: '?tab=trips' },
    { value: 'likes', label: '日本語', href: '?tab=likes', lang: 'ja' },
]

const readCurrent = () => screen.getAllByRole('link').map((link) => link.getAttribute('aria-current'))

describe('BarLinkGroup', () => {
    test('이름이 있는 묶음 안에서 항목마다 주소로 잇는다', () => {
        render(<BarLinkGroup label='프로필 탭' items={ITEMS} value='posts' />)

        expect(screen.getByRole('navigation', { name: '프로필 탭' })).toBeDefined()
        expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(ITEMS.map(({ href }) => href))
    })

    test('넘긴 rel 이 모든 항목에 붙는다', () => {
        const { rerender } = render(<BarLinkGroup label='카테고리' items={ITEMS} rel='nofollow' />)
        const readRel = () => screen.getAllByRole('link').map((link) => link.getAttribute('rel'))
        expect(readRel()).toEqual(['nofollow', 'nofollow', 'nofollow'])

        rerender(<BarLinkGroup label='카테고리' items={ITEMS} />)
        expect(readRel()).toEqual([null, null, null])
    })

    test('개수는 이름과 띄어 읽히고 언어가 다른 항목에 lang 이 있다', () => {
        render(<BarLinkGroup label='프로필 탭' items={ITEMS} />)

        expect(screen.getByRole('link', { name: '글 3' })).toBeDefined()
        expect(screen.getByRole('link', { name: '日本語' }).lang).toBe('ja')
    })

    test('거르기는 true, 탭은 page 로 지금 항목 하나만 알린다', () => {
        const { rerender } = render(<BarLinkGroup label='정렬' items={ITEMS} value='trips' />)
        expect(readCurrent()).toEqual([null, 'true', null])

        rerender(<BarLinkGroup label='정렬' items={ITEMS} value='trips' variant='tab' />)
        expect(readCurrent()).toEqual([null, 'page', null])
    })

    test('고른 값이 없으면 켜진 항목이 없다', () => {
        render(<BarLinkGroup label='언어' items={ITEMS} />)

        expect(readCurrent()).toEqual([null, null, null])
    })

    test('항목의 rel 은 그 항목에만 붙는다', () => {
        render(<BarLinkGroup label='카테고리' items={ITEMS.map((item) => (item.value === 'trips' ? { ...item, rel: 'nofollow' } : item))} />)

        expect(screen.getAllByRole('link').map((link) => link.getAttribute('rel'))).toEqual([null, 'nofollow', null])
    })
})
