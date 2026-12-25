import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { UserRow } from '@shared/ui/user-row'

const USER = { name: '김하늘', avatarUrl: null }
const COVER_CLASS = 'after:inset-0'

const readRow = () => screen.getByRole('listitem')

describe('UserRow', () => {
    test('아이디에 @ 를 붙이고 설명이 있으면 설명을 보인다', () => {
        const { rerender } = render(<UserRow {...USER} handle='haneul' />)
        expect(screen.getByText('@haneul').classList.contains('font-mono')).toBe(true)

        rerender(<UserRow {...USER} handle='haneul' description='haneul@example.com' />)
        expect(screen.queryByText('@haneul')).toBeNull()
        expect(screen.getByText('haneul@example.com').getAttribute('title')).toBe('haneul@example.com')
    })

    test('아이디가 없으면 이름만 그리고 높이는 그대로다', () => {
        render(<UserRow {...USER} handle={null} />)

        expect(screen.queryByText('@')).toBeNull()
        expect(screen.getByText('김하늘').nextElementSibling).toBeNull()
        expect(readRow().classList.contains('h-14')).toBe(true)
    })

    test('행 전체 링크일 때만 이름 링크를 넓히고 호버 색을 준다', () => {
        const { rerender } = render(<UserRow {...USER} href='/u/haneul' />)
        const readLink = () => screen.getByRole('link', { name: '김하늘' })
        expect(readLink().classList.contains(COVER_CLASS)).toBe(false)
        expect(readRow().classList.contains('hover:bg-muted/45')).toBe(false)

        rerender(<UserRow {...USER} href='/u/haneul' isRowLink />)
        expect(readLink().getAttribute('href')).toBe('/u/haneul')
        expect(readLink().classList.contains(COVER_CLASS)).toBe(true)
        expect(readRow().classList.contains('hover:bg-muted/45')).toBe(true)
    })

    test('행 전체 링크의 설명에는 링크가 덮는 아랫줄까지 넣는다', () => {
        const { rerender } = render(<UserRow {...USER} handle='haneul' href='/u/haneul' isRowLink />)
        const readTitle = () => screen.getByRole('link', { name: '김하늘' }).getAttribute('title')
        expect(readTitle()).toBe('김하늘\n@haneul')

        rerender(<UserRow {...USER} href='/u/haneul' isRowLink />)
        expect(readTitle()).toBe('김하늘')

        rerender(<UserRow {...USER} handle='haneul' href='/u/haneul' />)
        expect(readTitle()).toBe('김하늘')
    })

    test('주소가 없으면 링크가 없고 오른쪽 버튼은 눌린다', () => {
        const onUnblock = mock()
        render(<UserRow {...USER} isRowLink trailing={<button onClick={onUnblock}>김하늘 차단 해제</button>} />)

        fireEvent.click(screen.getByRole('button', { name: '김하늘 차단 해제' }))

        expect(onUnblock).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('link')).toBeNull()
        expect(readRow().classList.contains('hover:bg-muted/45')).toBe(false)
    })
})
