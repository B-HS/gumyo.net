import { beforeEach, expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { setUpFakeToast } from '@tests/support/fake-toast'

const createCategory = mock<(label: string) => Promise<ActionResult<{ categoryId: number; category: string; isHide: boolean }>>>()
const createTag = mock<(label: string) => Promise<ActionResult<{ tagId: number; tag: string }>>>()
const handleBeforeRevalidate = mock()
const { showSuccess, showError } = setUpFakeToast()

mock.module('@entities/category/category.action', () => ({ createCategoryAction: createCategory }))
mock.module('@entities/tag/tag.action', () => ({ createTagAction: createTag }))

const { useEditorTaxonomy } = await import('@widgets/blog/editor/use-editor-taxonomy')

const CATEGORY = { categoryId: 1, category: '개발', postCount: 2 }
const TAG = { tagId: 3, tag: 'bun', postCount: 1 }

const renderTaxonomy = () =>
    renderHook(() =>
        useEditorTaxonomy({
            categories: [CATEGORY],
            tags: [TAG],
            categoryRefs: [
                { categoryId: 1, category: '개발' },
                { categoryId: 9, category: '숨긴 분류' },
            ],
            tagRefs: [
                { tagId: 3, tag: 'bun' },
                { tagId: 5, tag: 'zod' },
            ],
            onBeforeRevalidate: handleBeforeRevalidate,
        }),
    ).result

beforeEach(() => [createCategory, createTag, handleBeforeRevalidate].forEach((fake) => fake.mockReset()))

test('글이 쓰는 항목이 목록에 없으면 한 번만 더한다', () => {
    const taxonomy = renderTaxonomy()

    expect(taxonomy.current.categoryOptions).toEqual([CATEGORY, { categoryId: 9, category: '숨긴 분류', postCount: 0 }])
    expect(taxonomy.current.tagOptions).toEqual([TAG, { tagId: 5, tag: 'zod', postCount: 0 }])
})

test('있는 이름을 만들면 있는 항목을 주고 목록을 늘리지 않는다', async () => {
    createCategory.mockResolvedValueOnce({ success: true, data: { categoryId: 9, category: '숨긴 분류', isHide: true } })
    createTag.mockResolvedValueOnce({ success: true, data: { tagId: 3, tag: 'bun' } })
    const taxonomy = renderTaxonomy()

    expect(await act(() => taxonomy.current.addCategory('숨긴 분류'))).toMatchObject({ categoryId: 9 })
    expect(await act(() => taxonomy.current.addTag('Bun'))).toEqual(TAG)
    expect([taxonomy.current.categoryOptions.length, taxonomy.current.tagOptions.length]).toEqual([2, 2])
    expect(showSuccess).not.toHaveBeenCalled()
})

test('새 항목은 입력을 넘겨준 뒤 만들고 목록에 더한다', async () => {
    createTag.mockResolvedValueOnce({ success: true, data: { tagId: 8, tag: 'rust' } })
    const taxonomy = renderTaxonomy()
    await act(() => taxonomy.current.addTag('rust'))

    expect(handleBeforeRevalidate).toHaveBeenCalledTimes(1)
    expect(taxonomy.current.tagOptions.at(-1)).toEqual({ tagId: 8, tag: 'rust', postCount: 0 })
    expect(showSuccess.mock.calls).toEqual([['태그를 추가했습니다']])
})

test('만들지 못하면 알리고 목록을 그대로 둔다', async () => {
    createCategory.mockResolvedValueOnce(createActionFailure(new ApiError('FORBIDDEN')))
    const taxonomy = renderTaxonomy()

    expect(await act(() => taxonomy.current.addCategory('새 분류'))).toBeNull()
    expect(taxonomy.current.categoryOptions).toHaveLength(2)
    expect(showError.mock.calls).toEqual([['카테고리를 추가하지 못했습니다']])
})
