import { describe, it, expect, mock } from 'bun:test'
import { render, fireEvent, waitFor } from '@testing-library/react'
import { SortableList, type SortableListAnnouncements } from '@shared/mail/ui/sortable-list'

type Entry = { id: number; name: string }

const ALPHA: Entry = { id: 1, name: 'Alpha' }
const BETA: Entry = { id: 2, name: 'Beta' }
const GAMMA: Entry = { id: 3, name: 'Gamma' }
const ITEMS = [ALPHA, BETA, GAMMA]

const INSTRUCTIONS = 'Use the arrow keys to reorder'

const createAnnouncements = () => ({
    instructions: INSTRUCTIONS,
    onPickUp: mock<SortableListAnnouncements['onPickUp']>(({ id, position, total }) => `picked ${id} ${position}/${total}`),
    onMove: mock<SortableListAnnouncements['onMove']>(({ id, position, total }) => `moved ${id} ${position}/${total}`),
    onDrop: mock<SortableListAnnouncements['onDrop']>(({ id, position, total }) => `dropped ${id} ${position}/${total}`),
    onCancel: mock<SortableListAnnouncements['onCancel']>(({ id, position }) => `cancelled ${id} ${position}`),
})

const renderList = (items: Entry[], onReorder = mock(), announcements = createAnnouncements()) => {
    const element = (nextItems: Entry[]) => (
        <SortableList
            items={nextItems}
            onReorder={onReorder}
            announcements={announcements}
            as='ul'
            label='Accounts'
            renderItem={(item, { itemProps, handleProps, position, total }) => {
                const { listeners, ...buttonProps } = handleProps
                return (
                    <li {...itemProps} data-position={`${position}/${total}`}>
                        <button type='button' aria-label={`Reorder ${item.name}`} {...buttonProps} {...listeners} />
                        <span>{item.name}</span>
                    </li>
                )
            }}
        />
    )
    const view = render(element(items))
    const readOrder = () => view.getAllByRole('listitem').map((row) => row.textContent)
    const rerenderWith = (nextItems: Entry[]) => view.rerender(element(nextItems))
    return { ...view, onReorder, announcements, readOrder, rerenderWith }
}

describe('SortableList', () => {
    it('항목을 받은 순서대로 그리고 위치를 내준다', () => {
        const { readOrder, getByRole, getAllByRole } = renderList(ITEMS)
        expect(getByRole('list', { name: 'Accounts' })).toBeDefined()
        expect(readOrder()).toEqual(['Alpha', 'Beta', 'Gamma'])
        expect(getAllByRole('listitem').map((row) => row.getAttribute('data-position'))).toEqual(['1/3', '2/3', '3/3'])
    })

    it('손잡이에서 아래 화살표를 누르면 한 칸 옮기고 onReorder 와 이동 안내를 낸다', async () => {
        const { getByRole, getByText, readOrder, onReorder, announcements } = renderList(ITEMS)
        const handle = getByRole('button', { name: 'Reorder Alpha' })
        handle.focus()

        fireEvent.keyDown(handle, { key: 'ArrowDown', code: 'ArrowDown' })

        expect(onReorder).toHaveBeenCalledTimes(1)
        expect(onReorder).toHaveBeenCalledWith([2, 1, 3])
        expect(readOrder()).toEqual(['Beta', 'Alpha', 'Gamma'])
        expect(announcements.onMove).toHaveBeenCalledWith({ id: 1, position: 2, total: 3 })
        expect(getByText('moved 1 2/3').getAttribute('aria-live')).toBe('polite')
        await waitFor(() => expect(document.activeElement).toBe(getByRole('button', { name: 'Reorder Alpha' })))
    })

    it('위 화살표는 한 칸 위로 옮긴다', () => {
        const { getByRole, onReorder } = renderList(ITEMS)
        fireEvent.keyDown(getByRole('button', { name: 'Reorder Gamma' }), { key: 'ArrowUp', code: 'ArrowUp' })
        expect(onReorder).toHaveBeenCalledWith([1, 3, 2])
    })

    it('목록 끝에서는 옮기지 않고 보조 키가 눌리면 무시한다', () => {
        const { getByRole, onReorder } = renderList(ITEMS)
        fireEvent.keyDown(getByRole('button', { name: 'Reorder Alpha' }), { key: 'ArrowUp', code: 'ArrowUp' })
        fireEvent.keyDown(getByRole('button', { name: 'Reorder Gamma' }), { key: 'ArrowDown', code: 'ArrowDown' })
        fireEvent.keyDown(getByRole('button', { name: 'Reorder Beta' }), { key: 'ArrowDown', code: 'ArrowDown', shiftKey: true })
        expect(onReorder).not.toHaveBeenCalled()
    })

    it('사용처가 새 순서를 주면 그 순서를 따르고, 되돌린 순서도 그대로 보인다', () => {
        const { getByRole, readOrder, rerenderWith } = renderList(ITEMS)
        fireEvent.keyDown(getByRole('button', { name: 'Reorder Alpha' }), { key: 'ArrowDown', code: 'ArrowDown' })
        expect(readOrder()).toEqual(['Beta', 'Alpha', 'Gamma'])

        rerenderWith([BETA, ALPHA, GAMMA])
        expect(readOrder()).toEqual(['Beta', 'Alpha', 'Gamma'])

        rerenderWith(ITEMS)
        expect(readOrder()).toEqual(['Alpha', 'Beta', 'Gamma'])
    })

    it('스크린리더 안내 문구를 손잡이의 설명으로 연결한다', async () => {
        const { getByRole } = renderList(ITEMS)
        const describedBy = getByRole('button', { name: 'Reorder Beta' }).getAttribute('aria-describedby')
        expect(describedBy).toBeTruthy()
        await waitFor(() => expect(document.getElementById(String(describedBy))?.textContent).toBe(INSTRUCTIONS))
    })

    it('스페이스로 집으면 키보드 센서가 잡고, 잡은 동안의 화살표는 바로 옮기지 않으며 Esc 로 취소한다', async () => {
        const { getByRole, onReorder, announcements } = renderList(ITEMS)
        const handle = getByRole('button', { name: 'Reorder Alpha' })
        handle.focus()

        fireEvent.keyDown(handle, { key: ' ', code: 'Space' })
        await waitFor(() => expect(announcements.onPickUp).toHaveBeenCalledWith({ id: 1, position: 1, total: 3 }))
        expect(handle.getAttribute('aria-pressed')).toBe('true')

        fireEvent.keyDown(handle, { key: 'ArrowDown', code: 'ArrowDown' })
        expect(onReorder).not.toHaveBeenCalled()

        await new Promise((resolve) => setTimeout(resolve, 10))
        fireEvent.keyDown(handle, { key: 'Escape', code: 'Escape' })
        await waitFor(() => expect(announcements.onCancel).toHaveBeenCalled())
        expect(onReorder).not.toHaveBeenCalled()
    })
})
