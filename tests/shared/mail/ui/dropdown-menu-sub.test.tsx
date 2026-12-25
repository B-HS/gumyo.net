import { describe, it, expect, mock } from 'bun:test'
import { render, fireEvent, waitFor } from '@testing-library/react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@shared/mail/ui/dropdown-menu-sub'

const openMenu = (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
    fireEvent.pointerUp(trigger, { button: 0 })
    fireEvent.click(trigger)
}

const renderMenu = (onSelect = mock()) => {
    const view = render(
        <DropdownMenu>
            <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <DropdownMenuItem>Reply</DropdownMenuItem>
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>Move to folder</DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className='max-h-72 overflow-y-auto'>
                        <DropdownMenuItem onSelect={onSelect}>Archive</DropdownMenuItem>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
            </DropdownMenuContent>
        </DropdownMenu>,
    )
    return { ...view, onSelect }
}

describe('DropdownMenuSub', () => {
    it('패키지 메뉴 안에서 하위 메뉴 트리거를 메뉴 행으로 그린다', async () => {
        const { getByText, findByRole } = renderMenu()
        openMenu(getByText('Actions'))
        const subTrigger = await findByRole('menuitem', { name: 'Move to folder' })
        expect(subTrigger.getAttribute('aria-haspopup')).toBe('menu')
        expect(subTrigger.getAttribute('data-slot')).toBe('dropdown-menu-sub-trigger')
        expect(subTrigger.className).toContain('h-7')
    })

    it('트리거를 누르면 하위 메뉴가 열리고 항목을 고를 수 있다', async () => {
        const { getByText, findByRole, onSelect } = renderMenu()
        openMenu(getByText('Actions'))
        const subTrigger = await findByRole('menuitem', { name: 'Move to folder' })

        fireEvent.click(subTrigger)

        await waitFor(() => expect(getByText('Archive')).toBeDefined())
        expect(subTrigger.getAttribute('data-state')).toBe('open')
        const subContent = document.querySelector('[data-slot="dropdown-menu-sub-content"]')
        expect(subContent?.className).toContain('max-h-72')
        expect(subContent?.className).toContain('shadow-lg')
        fireEvent.click(getByText('Archive'))
        expect(onSelect).toHaveBeenCalledTimes(1)
    })

    it('오른쪽 화살표로도 하위 메뉴를 연다', async () => {
        const { getByText, findByRole } = renderMenu()
        openMenu(getByText('Actions'))
        const subTrigger = await findByRole('menuitem', { name: 'Move to folder' })

        fireEvent.keyDown(subTrigger, { key: 'ArrowRight' })

        await waitFor(() => expect(getByText('Archive')).toBeDefined())
    })
})
