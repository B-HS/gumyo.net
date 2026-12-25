import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FolderPicker, type FolderPickerProps } from '@features/folder-picker/folder-picker'
import { FolderPickerSkeleton } from '@features/folder-picker/folder-picker-skeleton'

const TEXT = {
    title: '폴더로 이동',
    listLabel: '옮길 폴더',
    emptyLabel: '옮길 수 있는 폴더가 없습니다',
    submitLabel: '이동',
    cancelLabel: '취소',
}
const ITEMS = [
    { id: null, name: '나의 스토리지', depth: 0 },
    { id: 'contracts', name: '계약서', depth: 1, isDisabled: true },
    { id: 'photos', name: '사진', depth: 1 },
    { id: 'winter', name: '겨울', depth: 2 },
]

const renderPicker = (props: Partial<FolderPickerProps> = {}) => {
    const onSubmit = mock(async (folderId: string | null) => folderId !== undefined)
    const onOpenChange = mock()
    const createPicker = (nextProps: Partial<FolderPickerProps> = {}) => (
        <FolderPicker {...TEXT} open items={ITEMS} onSubmit={onSubmit} onOpenChange={onOpenChange} {...props} {...nextProps} />
    )
    const { rerender } = render(createPicker())
    return { onSubmit, onOpenChange, update: (nextProps: Partial<FolderPickerProps>) => rerender(createPicker(nextProps)) }
}

const getList = () => screen.getByRole('tree', { name: TEXT.listLabel })
const press = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(getList(), { key }))
const pressEnter = () => act(async () => fireEvent.keyDown(getList(), { key: 'Enter' }))
const getActiveName = () => document.getElementById(getList().getAttribute('aria-activedescendant') ?? '')?.textContent
const getChosenNames = () => screen.queryAllByRole('treeitem', { selected: true }).map(({ textContent }) => textContent)
const getFocusedText = () => document.activeElement?.textContent

describe('FolderPicker', () => {
    test('열면 목록에 초점이 가고 고르기 전에는 옮길 수 없다', async () => {
        const { onSubmit } = renderPicker()
        await pressEnter()

        expect(document.activeElement === getList()).toBe(true)
        expect(getChosenNames()).toEqual([])
        expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.submitLabel }).disabled).toBe(true)
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('닫을 때 넘긴 함수를 부른다', async () => {
        const onCloseAutoFocus = mock()
        const { update } = renderPicker({ onCloseAutoFocus })
        update({ open: false })

        await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1))
    })

    test('화살표는 막힌 폴더를 건너뛰고 고른 폴더를 보조기기에 알린다', () => {
        renderPicker()

        press('ArrowDown')
        expect([getActiveName(), getChosenNames()]).toEqual(['나의 스토리지', ['나의 스토리지']])
        press('ArrowDown')
        expect([getActiveName(), getChosenNames()]).toEqual(['사진', ['사진']])
        press('End', 'ArrowDown')
        expect(getActiveName()).toBe('겨울')
        press('Home', 'ArrowUp')
        expect(getActiveName()).toBe('나의 스토리지')
    })

    test('이름이 같은 폴더도 단계로 구분되고 좌우 화살표로 위아래 단계를 오간다', () => {
        renderPicker({
            items: [
                { id: null, name: '나의 스토리지', depth: 0 },
                { id: 'trip', name: '여행', depth: 1 },
                { id: 'trip-photos', name: '사진', depth: 2 },
                { id: 'photos', name: '사진', depth: 1 },
            ],
        })
        expect(screen.getAllByRole('treeitem').map((item) => [item.textContent, item.getAttribute('aria-level')])).toEqual([
            ['나의 스토리지', '1'],
            ['여행', '2'],
            ['사진', '3'],
            ['사진', '2'],
        ])

        press('ArrowLeft', 'ArrowRight')
        expect(getChosenNames()).toEqual([])
        press('ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight')
        expect(document.getElementById(getList().getAttribute('aria-activedescendant') ?? '')?.getAttribute('aria-level')).toBe('3')
        press('ArrowLeft')
        expect(getActiveName()).toBe('여행')
        press('End', 'ArrowLeft')
        expect(getActiveName()).toBe('나의 스토리지')
    })

    test('막힌 폴더로는 좌우 화살표로도 옮기지 않는다', () => {
        renderPicker({
            items: [
                { id: 'here', name: '지금 폴더', depth: 0, isDisabled: true },
                { id: 'child', name: '아래 폴더', depth: 1 },
                { id: 'moved', name: '옮길 폴더', depth: 2, isDisabled: true },
            ],
        })
        press('ArrowDown', 'ArrowLeft', 'ArrowRight')

        expect(getChosenNames()).toEqual(['아래 폴더'])
    })

    test('Enter 로 옮기고 성공하면 닫는다. 최상위는 null 로 보낸다', async () => {
        const { onSubmit, onOpenChange } = renderPicker()
        press('ArrowDown')
        await pressEnter()

        expect(onSubmit.mock.calls).toEqual([[null]])
        expect(onOpenChange.mock.calls).toEqual([[false]])
    })

    test('막힌 폴더는 눌러도 고르지 않는다', () => {
        renderPicker()
        const disabledItem = screen.getByRole('treeitem', { name: '계약서' })
        fireEvent.click(disabledItem)

        expect(disabledItem.getAttribute('aria-disabled')).toBe('true')
        expect(getChosenNames()).toEqual([])
    })

    test('실패하면 고른 폴더를 남긴 채 열어 둔다', async () => {
        const { onOpenChange } = renderPicker({ onSubmit: async () => false })
        fireEvent.click(screen.getByRole('treeitem', { name: '겨울' }))
        await act(async () => fireEvent.click(screen.getByRole('button', { name: TEXT.submitLabel })))

        expect(getChosenNames()).toEqual(['겨울'])
        expect(onOpenChange).not.toHaveBeenCalled()
    })

    test('옮기는 동안에는 방향키와 누르기로 고른 폴더가 바뀌지 않는다', async () => {
        const request = Promise.withResolvers<boolean>()
        const onSubmit = mock(() => request.promise)
        renderPicker({ onSubmit })
        press('End')
        await pressEnter()
        press('ArrowUp', 'ArrowLeft', 'Home')
        fireEvent.click(screen.getByRole('treeitem', { name: '사진' }))
        await pressEnter()

        expect([getChosenNames(), getList().getAttribute('aria-disabled'), onSubmit.mock.calls.length]).toEqual([['겨울'], 'true', 1])

        await act(async () => request.resolve(false))
        expect([getChosenNames(), getList().hasAttribute('aria-disabled')]).toEqual([['겨울'], false])
        press('ArrowUp')
        expect(getChosenNames()).toEqual(['사진'])
    })

    test('폴더가 없으면 안내를 보이고 취소에 초점을 둔다', () => {
        renderPicker({ items: [] })

        expect(screen.getByText(TEXT.emptyLabel).tagName).toBe('P')
        expect(getFocusedText()).toBe(TEXT.cancelLabel)
    })

    test('불러오는 동안 목록과 빈 안내 대신 상태를 보이고 목록이 나오면 초점을 옮긴다', () => {
        const { update } = renderPicker({ items: [], status: <FolderPickerSkeleton label='폴더를 불러오는 중' /> })

        expect(screen.getByRole('status', { name: '폴더를 불러오는 중' }).getAttribute('aria-busy')).toBe('true')
        expect([screen.queryAllByText(TEXT.emptyLabel).length, screen.queryAllByRole('tree').length]).toEqual([0, 0])
        expect(getFocusedText()).toBe(TEXT.cancelLabel)

        update({ items: ITEMS, status: undefined })
        expect(document.activeElement === getList()).toBe(true)
        press('ArrowDown')
        expect(getChosenNames()).toEqual(['나의 스토리지'])
    })

    test('실패한 자리의 버튼에 있던 초점은 목록이 나오면 목록으로 간다', () => {
        const { update } = renderPicker({ items: [], status: <button type='button'>다시 시도</button> })
        expect(getFocusedText()).toBe('다시 시도')

        update({ items: ITEMS, status: undefined })
        expect(document.activeElement === getList()).toBe(true)
    })

    test('목록이 나올 때 닫기 버튼에 있던 초점은 옮기지 않는다', () => {
        const { update } = renderPicker({ items: [], status: '불러오는 중' })
        const closeButton = screen.getByRole('button', { name: '닫기' })
        closeButton.focus()

        update({ items: ITEMS, status: undefined })
        expect(document.activeElement === closeButton).toBe(true)
    })

    test('목록이 있어도 상태를 보이는 동안에는 옮길 수 없다', () => {
        const { update } = renderPicker()
        press('End')
        update({ status: '다시 불러오는 중' })

        expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.submitLabel }).disabled).toBe(true)
    })
})
