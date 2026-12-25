import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { DropdownSubmenu } from '@shared/keyboard-studio/ui/dropdown-submenu'

test('오른쪽 화살표로 열어 항목을 고르고 왼쪽 화살표로 닫는다', async () => {
    const onSelect = mock()
    render(
        <DropdownMenu defaultOpen>
            <DropdownMenuTrigger>Tools</DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownSubmenu label='Apply color theme'>
                    <DropdownMenuItem onSelect={onSelect}>Dolch</DropdownMenuItem>
                </DropdownSubmenu>
            </DropdownMenuContent>
        </DropdownMenu>,
    )
    const trigger = screen.getByRole('menuitem', { name: 'Apply color theme' })

    act(() => trigger.focus())
    fireEvent.keyDown(trigger, { key: 'ArrowRight' })
    fireEvent.keyDown(await screen.findByRole('menuitem', { name: 'Dolch' }), { key: 'ArrowLeft' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    fireEvent.keyDown(trigger, { key: 'ArrowRight' })
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Dolch' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
})
