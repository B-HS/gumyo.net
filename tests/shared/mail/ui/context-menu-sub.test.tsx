import { describe, it, expect, mock } from 'bun:test'
import { render, fireEvent, waitFor } from '@testing-library/react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import { ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger } from '@shared/mail/ui/context-menu-sub'

const openContextMenu = (target: Element) => {
    fireEvent.pointerDown(target, { button: 2, ctrlKey: false })
    fireEvent.contextMenu(target)
}

const renderMenu = (onSelect = mock()) => {
    const view = render(
        <ContextMenu>
            <ContextMenuTrigger asChild>
                <div>Message row</div>
            </ContextMenuTrigger>
            <ContextMenuContent>
                <ContextMenuItem>Reply</ContextMenuItem>
                <ContextMenuSub>
                    <ContextMenuSubTrigger>Move to folder</ContextMenuSubTrigger>
                    <ContextMenuSubContent>
                        <ContextMenuItem onSelect={onSelect}>Archive</ContextMenuItem>
                    </ContextMenuSubContent>
                </ContextMenuSub>
            </ContextMenuContent>
        </ContextMenu>,
    )
    return { ...view, onSelect }
}

describe('ContextMenuSub', () => {
    it('우클릭 메뉴 안에서 하위 메뉴를 열고 항목을 고를 수 있다', async () => {
        const { getByText, findByRole, onSelect } = renderMenu()
        openContextMenu(getByText('Message row'))
        const subTrigger = await findByRole('menuitem', { name: 'Move to folder' })
        expect(subTrigger.getAttribute('data-slot')).toBe('context-menu-sub-trigger')
        expect(subTrigger.getAttribute('aria-haspopup')).toBe('menu')

        fireEvent.click(subTrigger)

        await waitFor(() => expect(getByText('Archive')).toBeDefined())
        expect(document.querySelector('[data-slot="context-menu-sub-content"]')).not.toBeNull()
        fireEvent.click(getByText('Archive'))
        expect(onSelect).toHaveBeenCalledTimes(1)
    })

    it('오른쪽 화살표로도 하위 메뉴를 연다', async () => {
        const { getByText, findByRole } = renderMenu()
        openContextMenu(getByText('Message row'))
        const subTrigger = await findByRole('menuitem', { name: 'Move to folder' })

        fireEvent.keyDown(subTrigger, { key: 'ArrowRight' })

        await waitFor(() => expect(getByText('Archive')).toBeDefined())
    })
})
