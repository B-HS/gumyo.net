import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { MessageRowSkeleton } from '@features/mail/message-row/message-row-skeleton'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderSkeleton = (count?: number) => render(<MessageRowSkeleton count={count} />, { wrapper: MailIntlWrapper })

afterEach(cleanup)

describe('메일 한 줄의 로딩 뼈대', () => {
    test('수를 주지 않으면 다섯 줄을 그린다', () => {
        const { container } = renderSkeleton()
        const rows = container.querySelectorAll('.border-b')
        expect(rows.length).toBe(5)
    })

    test('준 수만큼 그린다', () => {
        const { container } = renderSkeleton(3)
        const rows = container.querySelectorAll('.border-b')
        expect(rows.length).toBe(3)
    })

    test('마지막 행은 아래 선을 지워 아래 경계와 겹치지 않게 한다', () => {
        const { container } = renderSkeleton(3)
        const rows = container.querySelectorAll('.border-b')
        rows.forEach((row) => expect(row.className).toContain('last:border-b-0'))
    })

    test('목록 행과 같은 열 구조로 그리고 로딩 상태를 알린다', () => {
        const { container, getByRole } = renderSkeleton(1)
        expect(getByRole('status', { name: 'Loading...' })).toBeDefined()
        const row = container.querySelector('.border-b')
        expect(row?.className).toContain('py-2.5')
        expect(row?.querySelector('.size-1\\.5')).not.toBeNull()
        expect(row?.querySelectorAll('[data-slot="skeleton"]').length).toBe(5)
        expect(container.querySelector('.rounded-full')).toBeNull()
    })
})
