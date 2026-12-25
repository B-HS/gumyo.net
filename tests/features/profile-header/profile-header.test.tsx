import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { ProfileHeader, type ProfileHeaderProps } from '@features/profile-header/profile-header'

const PROPS: ProfileHeaderProps = {
    name: '김하늘',
    handle: 'haneul',
    avatarUrl: null,
    headingTag: 'h1',
    bio: '여행 일정을 기록합니다.\n주말에 자주 갑니다.',
    facts: [
        { id: 'points', label: '포인트', value: '1,240', isMono: true },
        { id: 'joined', label: '가입일', value: '2026.03.14', isMono: true },
    ],
}

describe('ProfileHeader', () => {
    test('이름이 정한 단계의 제목이고 구역의 이름이다', () => {
        const { rerender } = render(<ProfileHeader {...PROPS} />)
        expect(screen.getByRole('heading', { level: 1, name: '김하늘' })).toBeDefined()
        expect(screen.getByRole('region', { name: '김하늘' })).toBeDefined()

        rerender(<ProfileHeader {...PROPS} headingTag='h2' />)
        expect(screen.getByRole('heading', { level: 2, name: '김하늘' })).toBeDefined()
    })

    test('아이디에 @ 를 붙이고 소개의 줄바꿈을 남긴다', () => {
        render(<ProfileHeader {...PROPS} />)

        expect(screen.getByText('@haneul')).toBeDefined()
        expect(screen.getByText(/여행 일정을 기록합니다/).textContent).toBe('여행 일정을 기록합니다.\n주말에 자주 갑니다.')
        expect(screen.getByText(/여행 일정을 기록합니다/).classList.contains('whitespace-pre-wrap')).toBe(true)
    })

    test('없는 값의 자리를 만들지 않는다', () => {
        const { container, rerender } = render(<ProfileHeader {...PROPS} handle={null} bio='' />)
        const readSlots = () => ['plain-text', 'profile-banner', 'profile-action'].filter((slot) => container.querySelector(`[data-slot=${slot}]`))
        expect(readSlots()).toEqual([])
        expect(screen.queryByText(/@/)).toBeNull()

        rerender(<ProfileHeader {...PROPS} banner={<span />} action={<a href='/settings'>프로필 설정</a>} />)
        expect(readSlots()).toEqual(['plain-text', 'profile-banner', 'profile-action'])
        expect(screen.getByRole('link', { name: '프로필 설정' })).toBeDefined()
    })

    test('사실 칸을 이름과 값으로 묶고 배지는 이름에 섞지 않는다', () => {
        render(<ProfileHeader {...PROPS} badge={<span>비공개</span>} />)

        expect(screen.getAllByRole('term').map(({ textContent }) => textContent)).toEqual(['포인트', '가입일'])
        expect(screen.getAllByRole('definition').map(({ textContent }) => textContent)).toEqual(['1,240', '2026.03.14'])
        expect(screen.getByText('비공개')).toBeDefined()
        expect(screen.getByRole('heading').textContent).toBe('김하늘')
    })
})
