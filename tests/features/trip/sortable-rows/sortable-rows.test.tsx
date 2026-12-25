import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { reorderItems, resolveReorder } from '@features/trip/sortable-rows/reorder'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

MotionGlobalConfig.skipAnimations = true
mockNextIntl(ko)

const { SortableRow } = await import('@features/trip/sortable-rows/sortable-row')
const { SortableRows } = await import('@features/trip/sortable-rows/sortable-rows')

const ROWS = [
    { id: 'row-a', label: '첫 행' },
    { id: 'row-b', label: '둘째 행' },
    { id: 'row-c', label: '셋째 행' },
]

const ROW_IDS = ROWS.map((row) => row.id)

const renderRows = (onRemove: (id: string) => void) =>
    render(
        <TooltipProvider>
            <SortableRows ids={ROW_IDS} onReorder={() => undefined}>
                {ROWS.map((row, index) => (
                    <SortableRow key={row.id} id={row.id} index={index} removeLabel={`${row.label} 삭제`} onRemove={() => onRemove(row.id)}>
                        <span>{row.label}</span>
                    </SortableRow>
                ))}
            </SortableRows>
        </TooltipProvider>,
    )

describe('resolveReorder', () => {
    test('키 위치로 이동 정보를 만든다', () => {
        expect(resolveReorder(ROW_IDS, 'row-c', 'row-a')).toEqual({ from: 2, to: 0 })
    })

    test('같은 키거나 목록에 없는 키면 null 을 돌려준다', () => {
        expect(resolveReorder(ROW_IDS, 'row-a', 'row-a')).toBeNull()
        expect(resolveReorder(ROW_IDS, 'row-a', 'row-z')).toBeNull()
    })
})

describe('reorderItems', () => {
    test('원본을 바꾸지 않고 이동한 순서를 돌려준다', () => {
        const moved = reorderItems(ROW_IDS, { from: 0, to: 2 })
        expect(moved).toEqual(['row-b', 'row-c', 'row-a'])
        expect(ROW_IDS).toEqual(['row-a', 'row-b', 'row-c'])
    })
})

describe('SortableRows', () => {
    test('행 번호와 내용을 순서대로 렌더링한다', () => {
        renderRows(() => undefined)
        expect(screen.getByText('01')).toBeDefined()
        expect(screen.getByText('03')).toBeDefined()
        expect(screen.getByText('둘째 행')).toBeDefined()
    })

    test('화면 낭독기의 설명과 옮기는 동안의 안내가 화면의 언어로 나온다', async () => {
        renderRows(() => undefined)
        const [handle] = screen.getAllByRole('button', { name: ko.tripEditor.drag })
        const { role, instructions } = ko.tripEditor.reorder

        expect(handle?.getAttribute('aria-roledescription')).toBe(role)
        expect(document.getElementById(handle?.getAttribute('aria-describedby') ?? '')?.textContent).toBe(instructions)

        if (handle) fireEvent.keyDown(handle, { code: 'Space' })
        await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/^3개 중 \d번째/))
        await Bun.sleep(0)
        fireEvent.keyDown(document, { code: 'Escape' })
        await waitFor(() => expect(screen.getByRole('status').textContent).toBe('순서 변경을 취소했습니다. 항목은 1번째에 있습니다.'))
    })

    test('삭제 버튼이 해당 행의 콜백을 호출한다', () => {
        const onRemove = mock((id: string) => id)
        renderRows(onRemove)
        fireEvent.click(screen.getByLabelText('둘째 행 삭제'))
        expect(onRemove).toHaveBeenCalledTimes(1)
        expect(onRemove.mock.calls[0]![0]).toBe('row-b')
    })
})
