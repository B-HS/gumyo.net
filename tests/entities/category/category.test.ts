import { describe, expect, spyOn, test } from 'bun:test'
import { LOGIN_COOKIE, setUpFakeHub } from '@tests/support/fake-hub'

const { getAdminCategoryList, getCategoryList } = await import('@entities/category/category')
const { createCategoryAction, setCategoryHiddenAction } = await import('@entities/category/category.action')

const hub = setUpFakeHub()

const CATEGORY = { categoryId: 1, category: '개발', isHide: false } as const
const HIDDEN_CATEGORY = { categoryId: 2, category: '일기', isHide: true }

describe('카테고리 조회', () => {
    test('공개 목록은 쿠키 없이 받아 categories 태그로 캐시한다', async () => {
        hub.answer({ categories: [{ ...CATEGORY, postCount: 3 }] })

        expect(await getCategoryList()).toEqual([{ ...CATEGORY, postCount: 3 }])
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/blog/categories', cookie: null, visitor: null }])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['categories'] } })
    })

    test('숨긴 카테고리는 공개 목록에서 거절하고 관리자 목록에서는 받는다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        const categories = [{ ...HIDDEN_CATEGORY, postCount: 0, totalPostCount: 2 }]
        hub.answer({ categories })

        await expect(getCategoryList()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        expect(await getAdminCategoryList()).toEqual(categories)
        expect(hub.requests[1]).toMatchObject({ url: '/api/blog/admin/categories', cookie: LOGIN_COOKIE })
        consoleError.mockRestore()
    })
})

describe('카테고리 변경', () => {
    test('이름의 앞뒤 공백을 빼고 만든다. 같은 이름의 숨긴 카테고리가 와도 받는다', async () => {
        hub.answer(HIDDEN_CATEGORY)

        expect(await createCategoryAction(' 일기 ')).toEqual({ success: true, data: HIDDEN_CATEGORY })
        expect(hub.requests[0]).toMatchObject({ method: 'POST', url: '/api/blog/categories', body: { category: '일기' } })
        expect(hub.readExpiredTags()).toEqual(['categories'])
    })

    test('이름은 255자까지 받는다', async () => {
        hub.answer(CATEGORY)

        expect(await createCategoryAction('a'.repeat(255))).toMatchObject({ success: true })
    })

    test.each(['  ', 'a'.repeat(256)])('비었거나 긴 이름은 보내지 않는다', async (name) => {
        expect(await createCategoryAction(name)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
    })

    test.each([true, false])('숨김을 원하는 값 %p 로 바꾸고 목록을 비운다', async (isHide) => {
        hub.answer({ ...CATEGORY, isHide })

        expect(await setCategoryHiddenAction(1, isHide)).toEqual({ success: true, data: { ...CATEGORY, isHide } })
        expect(hub.requests[0]).toMatchObject({ method: 'PATCH', url: '/api/blog/admin/categories/1', body: { isHide } })
        expect(hub.readExpiredTags()).toEqual(['categories'])
    })
})
