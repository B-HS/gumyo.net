import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type FC, useState } from 'react'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

const TRIGGER_NAME = '글 관리 더보기'
const FOCUS_SETTLE_MS = 20
const trigger = (
    <button type='button' aria-label={TRIGGER_NAME}>
        더보기
    </button>
)
const editItem: ActionMenuItem = { key: 'edit', label: '편집', href: '/trips/1/edit' }
const deleteItem: ActionMenuItem = { key: 'delete', label: '삭제', isDestructive: true, onSelect: mock() }

const getTrigger = () => screen.getByRole('button', { name: TRIGGER_NAME })
const openMenu = () => act(async () => fireEvent.keyDown(getTrigger(), { key: 'ArrowDown' }))
const select = (name: string) =>
    act(async () => {
        fireEvent.click(screen.getByRole('menuitem', { name }))
        await Bun.sleep(FOCUS_SETTLE_MS)
    })

describe('ActionMenu', () => {
    test('주소가 있는 항목은 링크이고 위험 항목 앞에 선이 있다', async () => {
        render(<ActionMenu trigger={trigger} label='글 관리' items={[editItem, deleteItem]} />)
        await openMenu()

        const [edit, remove] = screen.getAllByRole('menuitem')
        expect([edit?.tagName, edit?.getAttribute('href'), remove?.textContent]).toEqual(['A', '/trips/1/edit', '삭제'])
        expect(remove?.previousElementSibling?.getAttribute('role')).toBe('separator')
    })

    test('위험 항목만 있으면 선이 없고 항목이 없으면 여는 버튼도 없다', async () => {
        const { rerender } = render(<ActionMenu trigger={trigger} items={[deleteItem]} />)
        await openMenu()
        expect(screen.queryByRole('separator')).toBeNull()

        rerender(<ActionMenu trigger={trigger} items={[]} />)
        expect(screen.queryByRole('button')).toBeNull()
    })

    test('막힌 항목은 고를 수 없다', async () => {
        const onSelect = mock()
        render(<ActionMenu trigger={trigger} items={[{ key: 'block', label: '차단', isDisabled: true, onSelect }]} />)
        await openMenu()
        await select('차단')

        expect(onSelect).not.toHaveBeenCalled()
    })

    test('메뉴에서 연 확인 창을 닫으면 초점이 여는 버튼으로 돌아온다', async () => {
        const Sample: FC = () => {
            const [isOpen, setIsOpen] = useState(false)

            return (
                <>
                    <ActionMenu trigger={trigger} items={[{ key: 'delete', label: '삭제', onSelect: () => setIsOpen(true) }]} />
                    <ConfirmDialog
                        open={isOpen}
                        onOpenChange={setIsOpen}
                        title='글 삭제'
                        description='되돌릴 수 없습니다.'
                        cancelLabel='취소'
                        confirmLabel='확인'
                        onConfirm={mock()}
                    />
                </>
            )
        }
        render(<Sample />)
        await openMenu()
        await select('삭제')
        const cancel = screen.getByRole('button', { name: '취소' })
        expect(document.activeElement === cancel).toBe(true)

        fireEvent.click(cancel)
        await waitFor(() => expect(document.activeElement === getTrigger()).toBe(true))
        expect(document.body.style.pointerEvents).not.toBe('none')
    })

    test('고른 일이 입력칸을 열며 옮긴 초점을 메뉴가 닫히며 빼앗지 않는다', async () => {
        const Sample: FC = () => {
            const [isEditing, setIsEditing] = useState(false)

            return (
                <>
                    <ActionMenu trigger={trigger} items={[{ key: 'edit', label: '수정', onSelect: () => setIsEditing(true) }]} />
                    {isEditing ? <input autoFocus aria-label='댓글 수정' /> : null}
                </>
            )
        }
        render(<Sample />)
        await openMenu()
        await select('수정')

        expect(screen.queryByRole('menu')).toBeNull()
        expect(document.activeElement === screen.getByRole('textbox')).toBe(true)
    })
})
