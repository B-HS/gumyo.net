import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import * as nextServer from 'next/server'
import { cleanup, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { publicPageSchema } from '@entities/memo/publication/public-page.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/server', () => ({ ...nextServer, connection: async () => {} }))
mock.module('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
mockNextIntl(memoKo)

const { default: PublicMemoPage, generateMetadata } = await import('@app/sites/memo/p/[slug]/[[...page]]/page')
const { PublicMemo } = await import('@widgets/memo/public-page/public-memo')
const { default: sitemap } = await import('@app/sites/memo/sitemap')

const PICTURE = 'data:image/webp;base64,bG9nbw=='
const PAGE = {
    site: {
        slug: 'jeju-trip',
        rootId: 'trip',
        isIndexed: false,
        allowsDuplicate: true,
        theme: 'dark',
        title: '우리 여행',
        description: '사흘 동안의 계획',
        imageFileId: null,
    },
    id: 'hotels',
    title: '숙소',
    updatedAt: '2026-12-29T08:31:00.000Z',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: '바다가 보이는 쪽' }] }],
    path: [{ id: 'trip', title: '우리 여행' }],
    children: [
        { id: 'list', title: '가져갈 것', icon: { type: 'picture', data: PICTURE } },
        { id: 'route', title: '가는 길', icon: { type: 'picture', data: 'https://other.example.com/look.png' } },
    ],
}

const createProps = (...page: string[]) => ({ params: Promise.resolve({ slug: 'jeju-trip', page }) })
const readDigest = async (run: () => unknown) => {
    try {
        await run()
        return null
    } catch (error) {
        return error instanceof Error && 'digest' in error ? error.digest : error
    }
}
const readPaths = (calls: ReturnType<typeof stubHub>) => calls.map(({ path }) => new URL(path, 'http://hub').pathname)

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('배포한 메모의 화면', () => {
    test('하위 페이지를 위로 가는 길과 함께 그린다', async () => {
        const calls = stubHub(() => createDataResponse(PAGE))
        await PublicMemoPage(createProps('hotels'))
        const { container } = render(
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>{await PublicMemo({ page: publicPageSchema.parse(PAGE) })}</TooltipProvider>
            </SetLocaleContext>,
        )

        expect(readPaths(calls)).toEqual(['/api/memo/public/jeju-trip/pages/hotels', '/api/memo/public/jeju-trip/views'])
        expect(screen.getByRole('heading', { level: 1, name: '숙소' })).toBeTruthy()
        expect(screen.getByText('바다가 보이는 쪽')).toBeTruthy()
        expect(screen.getAllByRole('link', { name: '우리 여행' }).map((link) => link.getAttribute('href'))).toEqual(['/p/jeju-trip', '/p/jeju-trip'])
        expect(screen.getByRole('link', { name: '가져갈 것' }).getAttribute('href')).toBe('/p/jeju-trip/list')
        expect([...container.querySelectorAll('nav img')].map((image) => image.getAttribute('src'))).toEqual([PICTURE])
        expect(container.querySelector('[data-slot="public-memo"]')?.getAttribute('data-theme')).toBe('dark')
    })

    test('검색 엔진에는 켠 것만 보인다', async () => {
        stubHub(() => createDataResponse(PAGE))
        expect(await generateMetadata(createProps('hotels'))).toMatchObject({
            title: { absolute: '숙소' },
            description: '사흘 동안의 계획',
            robots: { index: false, follow: false },
        })
        mock.restore()

        stubHub(() => createDataResponse({ ...PAGE, id: 'trip', site: { ...PAGE.site, isIndexed: true } }))
        expect(await generateMetadata(createProps())).toMatchObject({ title: { absolute: '우리 여행' }, robots: { index: true, follow: true } })
    })

    test('내린 메모와 없는 주소는 찾을 수 없다', async () => {
        const calls = stubHub(({ path }) => createErrorResponse(404, 'MEMO_PAGE_NOT_FOUND', path))
        expect(await readDigest(() => PublicMemoPage(createProps()))).toBe('NEXT_HTTP_ERROR_FALLBACK;404')
        expect(await readDigest(() => PublicMemoPage(createProps('hotels', 'more')))).toBe('NEXT_HTTP_ERROR_FALLBACK;404')
        expect(await readDigest(() => PublicMemoPage({ params: Promise.resolve({ slug: '..', page: [] }) }))).toBe('NEXT_HTTP_ERROR_FALLBACK;404')
        expect(calls).toHaveLength(1)
    })

    test('로그인한 사람만 보는 메모는 로그인한 뒤에 돌아온다', async () => {
        stubHub(({ path }) => createErrorResponse(401, 'UNAUTHORIZED', path))
        expect(await readDigest(() => PublicMemoPage(createProps('hotels')))).toBe('NEXT_REDIRECT;replace;/login?next=%2Fp%2Fjeju-trip%2Fhotels;307;')
    })
})

describe('sitemap', () => {
    test('검색 엔진에 보이는 메모만 낸다', async () => {
        stubHub(() => createDataResponse([{ slug: 'jeju-trip', updatedAt: PAGE.updatedAt }]))
        expect(await sitemap()).toEqual([{ url: 'https://memo.gumyo.net/p/jeju-trip', lastModified: PAGE.updatedAt }])
    })

    test('hub 가 답하지 않으면 비운다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        stubHub(({ path }) => createErrorResponse(503, 'SERVICE_UNAVAILABLE', path))
        expect(await sitemap()).toEqual([])
        expect(logError).toHaveBeenCalled()
    })
})
