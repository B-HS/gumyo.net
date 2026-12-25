import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import type { CategoryRow } from '@widgets/gumyo/taxonomy-list/taxonomy-row'

const HAS_POSTS = createActionFailure(new ApiError('BLOG_CATEGORY_HAS_POSTS', 'has posts', { status: 409 }))
const NOT_FOUND = createActionFailure(new ApiError('BLOG_CATEGORY_NOT_FOUND', 'not found', { status: 404 }))

const refresh = mock()
const deleteCategoryAction = mock(async (categoryId: number, moveTo?: number): Promise<unknown> => ({ success: true, data: { categoryId, moveTo } }))

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
mock.module('@entities/category/category.action', () => ({
    createCategoryAction: mock(),
    renameCategoryAction: mock(),
    setCategoryHiddenAction: mock(),
    deleteCategoryAction,
}))

const { CategoryDeleteDialog } = await import('@widgets/gumyo/taxonomy-list/category-delete-dialog.client')

const EMPTY: CategoryRow = { kind: 'category', id: 1, name: '빈 것', postCount: 0, totalPostCount: 0, isHide: false }
const USED: CategoryRow = { kind: 'category', id: 2, name: '쓰는 것', postCount: 1, totalPostCount: 3, isHide: true }

const renderDialog = (category: CategoryRow, categories: readonly CategoryRow[] = [EMPTY, USED]) => {
    const onOpenChange = mock()
    render(<CategoryDeleteDialog category={category} categories={categories} open onOpenChange={onOpenChange} onCloseAutoFocus={mock()} />, {
        wrapper: createQueryWrapper(new QueryClient()),
    })
    return onOpenChange
}

afterEach(() => {
    deleteCategoryAction.mockClear()
    refresh.mockClear()
})

test('글이 없으면 확인만 묻고 지운다', async () => {
    const onOpenChange = renderDialog(EMPTY)

    expect(screen.queryByRole('combobox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(deleteCategoryAction.mock.calls).toEqual([[1, undefined]])
})

test('글이 있으면 옮길 카테고리를 고르기 전에는 지우지 않고, 자기 자신은 고를 수 없다', async () => {
    const onOpenChange = renderDialog(USED)

    const select = screen.getByRole('combobox', { name: '옮길 카테고리' })
    expect(within(select).queryByRole('option', { name: /쓰는 것/ })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '옮기고 삭제' }))
    expect(await screen.findByText('옮길 카테고리를 고르세요.')).toBeTruthy()
    expect(deleteCategoryAction).not.toHaveBeenCalled()

    fireEvent.change(select, { target: { value: '1' } })
    await waitFor(() => expect(screen.getByRole('button', { name: '옮기고 삭제' }).getAttribute('aria-busy')).not.toBe('true'))
    fireEvent.click(screen.getByRole('button', { name: '옮기고 삭제' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(deleteCategoryAction.mock.calls).toEqual([[2, 1]])
})

test('글 수가 0 인데 hub 가 거절하면 창을 닫지 않고 옮길 카테고리를 고르게 한다', async () => {
    deleteCategoryAction.mockImplementationOnce(async () => HAS_POSTS)
    const onOpenChange = renderDialog(EMPTY)

    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    const select = await screen.findByRole('combobox', { name: '옮길 카테고리' })
    expect(screen.getByText('작업 중인 글이 이 카테고리를 쓰고 있습니다. 옮길 카테고리를 고르세요.')).toBeTruthy()
    expect(onOpenChange).not.toHaveBeenCalled()

    fireEvent.change(select, { target: { value: '2' } })
    fireEvent.click(await screen.findByRole('button', { name: '옮기고 삭제' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(deleteCategoryAction.mock.calls).toEqual([
        [1, undefined],
        [1, 2],
    ])
})

test('이미 없는 카테고리면 창을 닫고 목록을 다시 읽는다', async () => {
    deleteCategoryAction.mockImplementationOnce(async () => NOT_FOUND)
    const onOpenChange = renderDialog(EMPTY)

    fireEvent.click(screen.getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(refresh).toHaveBeenCalledTimes(1)
})
