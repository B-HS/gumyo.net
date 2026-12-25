import { describe, expect, spyOn, test } from 'bun:test'
import { CATEGORY_ERROR_CODE } from '@entities/category/category.schema'
import { LOGIN_COOKIE, setUpFakeHub } from '@tests/support/fake-hub'

const { getAdminCategoryList, getCategoryList } = await import('@entities/category/category')
const { createCategoryAction, deleteCategoryAction, renameCategoryAction, setCategoryHiddenAction } =
    await import('@entities/category/category.action')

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

    test('이름은 글에도 붙어 나오므로 바꾸면 글 캐시까지 비운다', async () => {
        hub.answer(CATEGORY)

        expect(await renameCategoryAction(1, ' 개발 ')).toEqual({ success: true, data: CATEGORY })
        expect(hub.requests[0]).toMatchObject({ method: 'PATCH', url: '/api/blog/admin/categories/1', body: { category: '개발' } })
        expect(hub.readExpiredTags()).toEqual(['categories', 'posts'])
    })

    test('이미 있는 이름으로 바꾸면 코드를 돌려주고 캐시를 비우지 않는다', async () => {
        hub.reject('BLOG_CATEGORY_DUPLICATE', 409)

        expect(await renameCategoryAction(1, '일기')).toMatchObject({ success: false, error: { code: CATEGORY_ERROR_CODE.DUPLICATE } })
        expect(hub.readExpiredTags()).toEqual([])
    })

    test.each([
        [undefined, '/api/blog/admin/categories/1', ['categories']],
        [2, '/api/blog/admin/categories/1?moveTo=2', ['categories', 'posts']],
    ])('옮길 카테고리가 %p 일 때 지운다', async (moveTo, url, tags) => {
        hub.answer({ categoryId: 1 })

        expect(await deleteCategoryAction(1, moveTo)).toEqual({ success: true, data: { categoryId: 1 } })
        expect(hub.requests).toMatchObject([{ method: 'DELETE', url, cookie: LOGIN_COOKIE }])
        expect(hub.readExpiredTags()).toEqual(tags)
    })

    test('글이 남은 카테고리는 지우지 않고 코드를 돌려준다', async () => {
        hub.reject('BLOG_CATEGORY_HAS_POSTS', 409)

        expect(await deleteCategoryAction(1)).toMatchObject({ success: false, error: { code: CATEGORY_ERROR_CODE.HAS_POSTS } })
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('옮길 카테고리의 번호가 틀리면 옮기지 않고 지우는 요청으로 바뀌지 않는다', async () => {
        expect(await deleteCategoryAction(1, 0)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
    })
})
