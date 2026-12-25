import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { PostAuthor } = await import('@features/trip/post-author/post-author')

const AUTHOR = { name: '현석', username: 'hyunseok', image: null }

describe('PostAuthor', () => {
    test('이름은 프로필로 가는 링크이고 작성 시각을 한국 시각으로 보인다', () => {
        render(<PostAuthor author={AUTHOR} createdAt='2026-12-24T16:30:00.000Z' />)

        expect(screen.getByRole('link', { name: '현석' }).getAttribute('href')).toBe('/u/hyunseok')
        expect(screen.getByText('2026.12.25 01:30').getAttribute('datetime')).toBe('2026-12-25T01:30:00+09:00')
    })

    test('사용자명이 없으면 링크 없이 이름만 보이고, 시각을 주지 않으면 그리지 않는다', () => {
        const { container } = render(<PostAuthor author={{ ...AUTHOR, username: null }} />)

        expect(screen.getByText('현석')).toBeDefined()
        expect(screen.queryByRole('link')).toBeNull()
        expect(container.querySelector('time')).toBeNull()
    })
})
