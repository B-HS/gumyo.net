import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { QuickView } from '@features/gumyo/quick-view/quick-view'

const ITEMS = [{ id: 'role', label: '역할', value: '관리자' }]

test('값과 상세로 가는 링크를 보이고 닫는다', () => {
    const handleOpenChange = mock()
    render(<QuickView isOpen title='a@example.test' description='사용자 요약' items={ITEMS} href='/admin/users/u1' onOpenChange={handleOpenChange} />)

    expect(screen.getByRole('dialog', { name: 'a@example.test' }).textContent).toContain('관리자')
    expect(screen.getByRole('link', { name: '전체 보기' }).getAttribute('href')).toBe('/admin/users/u1')
    fireEvent.click(screen.getByRole('button', { name: '닫기' }))
    expect(handleOpenChange.mock.calls).toEqual([[false]])
})

test('상세 화면이 없으면 링크도 없다', () => {
    render(<QuickView isOpen title='기록' description='기록 요약' items={ITEMS} onOpenChange={() => {}} />)

    expect(screen.queryByRole('link')).toBeNull()
})
