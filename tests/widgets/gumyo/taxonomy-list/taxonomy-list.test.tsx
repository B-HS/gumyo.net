import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

const CATEGORIES = [
    { categoryId: 1, category: '일상', isHide: false, postCount: 2, totalPostCount: 9 },
    { categoryId: 2, category: '개발', isHide: true, postCount: 0, totalPostCount: 0 },
]
const TAGS = [{ tagId: 1, tag: 'react', postCount: 7 }]
const DUPLICATE_TEXT = '이미 있는 이름입니다.'

const createCategoryAction = mock(async (category: string) => ({ success: true, data: { categoryId: 3, category, isHide: false } }))
const renameTagAction = mock(async (tagId: number, tag: string): Promise<unknown> => ({ success: true, data: { tagId, tag } }))
const setCategoryHiddenAction = mock(async (categoryId: number, isHide: boolean) => ({
    success: true,
    data: { categoryId, category: '일상', isHide },
}))

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/blog/taxonomy',
    useRouter: () => ({ push: mock(), replace: mock(), refresh: mock() }),
}))
mock.module('@entities/category/category', () => ({ getAdminCategoryList: async () => CATEGORIES }))
mock.module('@entities/tag/tag', () => ({ getAdminTagList: async () => TAGS }))
mock.module('@entities/category/category.action', () => ({
    createCategoryAction,
    renameCategoryAction: mock(),
    setCategoryHiddenAction,
    deleteCategoryAction: mock(),
}))
mock.module('@entities/tag/tag.action', () => ({ createTagAction: mock(), renameTagAction, deleteTagAction: mock() }))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { taxonomyListSchema } = await import('@widgets/gumyo/taxonomy-list/taxonomy-row')
const { TaxonomyList } = await import('@widgets/gumyo/taxonomy-list/taxonomy-list')

const renderList = async (search = '', canChange = true) => {
    const list = await TaxonomyList({ query: parseListQuery(taxonomyListSchema, search), canWrite: canChange, canDelete: canChange })
    render(<TooltipProvider>{list}</TooltipProvider>, { wrapper: createQueryWrapper(new QueryClient()) })
}

const openMenu = async (button: string, item: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: button }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
    return screen.findByRole('dialog')
}

const submitName = (dialog: HTMLElement, name: string, button: string) => {
    fireEvent.change(within(dialog).getByRole('textbox', { name: '이름' }), { target: { value: name } })
    fireEvent.click(within(dialog).getByRole('button', { name: button }))
}

afterEach(() => {
    createCategoryAction.mockClear()
    renameTagAction.mockClear()
    setCategoryHiddenAction.mockClear()
})

test('카테고리와 태그를 한 표에 두고 글 수는 그 조건의 글 목록으로 간다', async () => {
    await renderList()

    expect(screen.getByRole('link', { name: '일상 글 2개 보기' }).getAttribute('href')).toBe('/admin/blog/posts?categoryId=1')
    expect(screen.getByRole('link', { name: 'react 글 7개 보기' }).getAttribute('href')).toBe('/admin/blog/posts?tagId=1')
    expect(screen.getAllByRole('switch')).toHaveLength(CATEGORIES.length)
    expect(screen.getByText(/숨겨도 글은 계속 공개됩니다/)).toBeTruthy()
})

test('권한이 없으면 추가, 스위치, 메뉴가 없고 숨김은 글자로 보인다', async () => {
    await renderList('', false)

    expect(screen.queryByRole('button', { name: '추가' })).toBeNull()
    expect(screen.queryAllByRole('switch')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /메뉴$/ })).toBeNull()
    expect(screen.getByText('숨김')).toBeTruthy()
})

test('숨김은 바꿀 값을 보낸다', async () => {
    await renderList()

    fireEvent.click(screen.getByRole('switch', { name: '일상 숨김' }))
    await waitFor(() => expect(setCategoryHiddenAction.mock.calls).toEqual([[1, true]]))
})

test('추가한 이름의 번호가 표에 있으면 이미 있는 이름이라고 알리고, 거른 목록에서도 찾는다', async () => {
    createCategoryAction.mockImplementationOnce(async () => ({ success: true, data: { categoryId: 1, category: '일상', isHide: false } }))
    await renderList('kind=tag')

    const dialog = await openMenu('추가', '카테고리 추가')
    expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: '추가' }).disabled).toBe(true)
    submitName(dialog, ' 일상 ', '추가')
    expect(await within(dialog).findByText(DUPLICATE_TEXT)).toBeTruthy()

    submitName(dialog, '새 이름', '추가')
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(createCategoryAction.mock.calls.map(([name]) => name)).toEqual(['일상', '새 이름'])
})

test('255자를 넘는 이름은 보내지 않고 칸 아래에 알린다', async () => {
    await renderList()

    const dialog = await openMenu('추가', '카테고리 추가')
    submitName(dialog, '가'.repeat(256), '추가')

    expect(await within(dialog).findByText('255자까지 쓸 수 있습니다.')).toBeTruthy()
    expect(createCategoryAction).not.toHaveBeenCalled()
})

test('이름 바꾸기의 중복도 칸 아래에 알린다', async () => {
    renameTagAction.mockImplementationOnce(async () => createActionFailure(new ApiError('BLOG_TAG_DUPLICATE', 'duplicate', { status: 409 })))
    await renderList()

    const dialog = await openMenu('react 태그 메뉴', '이름 바꾸기')
    submitName(dialog, 'next', '이름 바꾸기')

    expect(await within(dialog).findByText(DUPLICATE_TEXT)).toBeTruthy()
    expect(renameTagAction.mock.calls).toEqual([[1, 'next']])
})
