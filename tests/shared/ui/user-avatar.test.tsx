import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { UserAvatar } from '@shared/ui/user-avatar'

describe('UserAvatar', () => {
    test('머리글자는 두 자까지이고 읽어 주지 않는다', () => {
        render(<UserAvatar name='alex moon river' avatarUrl={null} />)

        expect(screen.getByText('AM').getAttribute('aria-hidden')).toBe('true')
    })

    test('24px 의 글자만 더 작다', () => {
        const { rerender } = render(<UserAvatar name='김하늘' avatarUrl={null} size={24} />)
        expect(screen.getByText('김').classList.contains('text-3xs')).toBe(true)

        rerender(<UserAvatar name='김하늘' avatarUrl={null} />)
        expect(screen.getByText('김').classList.contains('text-3xs')).toBe(false)
    })

    test('주소가 빈 글자면 그림을 요청하지 않는다', () => {
        const { container } = render(<UserAvatar name='김하늘' avatarUrl='' />)

        expect(container.querySelector('img')).toBeNull()
        expect(screen.getByText('김')).toBeDefined()
    })
})
