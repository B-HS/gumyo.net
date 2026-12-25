import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { createTranslator } from 'next-intl'
import en from '@shared/trip/messages/en.json'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { BoardLinks } = await import('@features/trip/community/board-links')
const { getBoardLabel } = await import('@features/trip/community/get-board-label')

describe('BoardLinks', () => {
    test('게시판마다 링크를 하나씩 그린다', () => {
        render(<BoardLinks />)
        const links = within(screen.getByRole('navigation', { name: '게시판 바로가기' })).getAllByRole('link')

        expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
            ['자유게시판', '/boards/free'],
            ['질문게시판', '/boards/qna'],
            ['여행 후기', '/boards/review'],
        ])
    })
})

describe('getBoardLabel', () => {
    const t = createTranslator({ locale: 'en', messages: en, namespace: 'community.boards' })

    test('기본 게시판은 DB 의 한국어 대신 화면의 언어로 쓴다', () => {
        expect(getBoardLabel(t, { key: 'free', name: '자유게시판', description: '설명' })).toEqual({
            name: en.community.boards.free.name,
            description: en.community.boards.free.description,
        })
    })

    test('문구가 없는 새 게시판은 DB 의 값을 쓴다', () => {
        expect(getBoardLabel(t, { key: 'notice', name: '공지', description: null })).toEqual({ name: '공지', description: undefined })
    })
})
