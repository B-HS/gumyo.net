import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { DropdownMenu, DropdownMenuContent } from '@sharpening/core/components/dropdown-menu'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

const OPTIONS = [
    { value: 'all', label: '전체' },
    { value: 'public', label: '公開', lang: 'ja' },
] as const

const renderMenu = () => {
    const handleChange = mock()
    render(
        <DropdownMenu open>
            <DropdownMenuContent>
                <RadioMenuGroup aria-label='공개 상태' value='all' options={OPTIONS} onChange={handleChange} />
            </DropdownMenuContent>
        </DropdownMenu>,
    )
    return handleChange
}

test('고른 값을 다시 누르면 알리지 않고 다른 값만 알린다', () => {
    const handleChange = renderMenu()
    fireEvent.click(screen.getByRole('menuitemradio', { name: '전체' }))
    expect(handleChange).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('menuitemradio', { name: '公開' }))
    expect(handleChange.mock.calls).toEqual([['public']])
})

test('묶음에 이름이 있고 지금 값과 항목의 언어를 알린다', () => {
    renderMenu()

    expect(screen.getByRole('group', { name: '공개 상태' })).toBeDefined()
    expect(screen.getByRole('menuitemradio', { name: '전체' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('menuitemradio', { name: '公開' }).lang).toBe('ja')
})
