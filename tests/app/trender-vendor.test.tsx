import { afterAll, afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { dehydrate, QueryClient } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { getArticleListState } from '@entities/trender/article/article'
import type { getReportList } from '@entities/trender/report/report'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

const readArticles = mock<typeof getArticleListState>()
const readReports = mock<typeof getReportList>()

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => '/vendor/google', useRouter: () => ({ refresh: mock(), push: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json(null)) }))
mock.module('@entities/trender/trender.action', () => ({ refreshTrender: mock() }))
mock.module('@entities/trender/article/article', () => ({ getArticleListState: readArticles }))
mock.module('@entities/trender/report/report', () => ({ getReportList: readReports }))

const { default: VendorPage } = await import('@app/sites/trender/vendor/[vendor]/page')
const { default: VendorReportPage } = await import('@app/sites/trender/vendor/report/[kind]/page')

const logError = spyOn(console, 'error')

const failToRead = async () => {
    throw new ApiError('HUB_UNAVAILABLE', undefined, { status: 502 })
}
const openVendor = async (vendor: string, search = {}) =>
    render(await VendorPage({ params: Promise.resolve({ vendor }), searchParams: Promise.resolve(search) }), {
        wrapper: createQueryWrapper(new QueryClient()),
    })
const openReports = async (kind: string) =>
    render(await VendorReportPage({ params: Promise.resolve({ kind }), searchParams: Promise.resolve({}) }), {
        wrapper: createQueryWrapper(new QueryClient()),
    })

beforeEach(() => {
    logError.mockImplementation(() => {})
    readArticles.mockReset().mockImplementation(async () => dehydrate(new QueryClient()))
    readReports.mockReset().mockImplementation(async () => [])
})

afterEach(cleanup)
afterAll(() => mock.restore())

test('기업 기사는 언어와 소스를 빼고 기업, 기간, 검색어로 읽는다', async () => {
    await openVendor('google', { period: '7d', q: ' 모델 ', lang: 'ja', source: '1' })

    expect(readArticles.mock.calls).toEqual([[{ vendor: 'google', period: '7d', q: '모델' }]])
    expect(screen.queryByRole('navigation', { name: '언어' })).toBeNull()
})

test('기사를 읽지 못해도 제목 막대, 기업 메뉴, 거르기가 남는다', async () => {
    readArticles.mockImplementation(failToRead)
    await openVendor('google')

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Google')
    expect(screen.getByRole('navigation', { name: '기업' })).toBeDefined()
    expect(screen.getByRole('searchbox')).toBeDefined()
    expect(screen.getByText('기사를 불러오지 못했습니다')).toBeDefined()
})

test('기업 리포트는 모든 기업의 것을 주기로 읽고, 없으면 안내를 보인다', async () => {
    await openReports('weekly')

    expect(readReports.mock.calls).toEqual([[{ scope: 'vendor', kind: 'weekly' }]])
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('주간 기업 리포트')
    expect(screen.getByText('아직 생성된 리포트가 없습니다')).toBeDefined()
})

test('리포트를 읽지 못해도 제목 막대와 기업 메뉴가 남는다', async () => {
    readReports.mockImplementation(failToRead)
    await openReports('daily')

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('일일 기업 리포트')
    expect(screen.getByRole('navigation', { name: '기업' })).toBeDefined()
    expect(screen.getByText('리포트를 불러오지 못했습니다')).toBeDefined()
})

test.each(['meta', 'report', 'toString'])('없는 기업 %s 는 404 다', async (vendor) => {
    await expect(openVendor(vendor)).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    expect(readArticles).not.toHaveBeenCalled()
})

test('없는 주기는 404 다', async () => {
    await expect(openReports('monthly')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    expect(readReports).not.toHaveBeenCalled()
})
