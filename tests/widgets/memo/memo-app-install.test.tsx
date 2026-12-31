import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { AppBuild } from '@entities/memo/app-build/app-build.schema'
import memoKo from '@shared/memo/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mockNextIntl(memoKo)

const { AppSettings } = await import('@widgets/memo/settings-pane/app-settings.client')

const LIST_LABEL = '앱 설치'
const IOS: AppBuild = { platform: 'ios', version: '1.0.0', build: 12, size: 34_000_000, createdAt: '2026-12-31T02:30:00.000Z' }
const MACOS: AppBuild = { ...IOS, platform: 'macos', build: 11 }

const IPHONE_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) Version/26.2 Mobile/15E148 Safari/604.1'
const INSTALL_URL = 'itms-services://?action=download-manifest&url=https://hub.test/manifest'
const FILE_URL = 'https://files.test/Memo.zip'

const start = (builds: readonly AppBuild[] | null) => {
    const calls = stubHub(({ path }) => {
        if (builds === null) return createErrorResponse(403, 'FORBIDDEN', 'Administrators only')
        if (path.endsWith('/ios/link')) return createDataResponse({ url: INSTALL_URL, expiresAt: IOS.createdAt })
        if (path.endsWith('/macos/link')) return createDataResponse({ url: FILE_URL, expiresAt: IOS.createdAt })
        return createDataResponse(builds)
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <AppSettings />
        </Wrapper>,
    )
    return calls
}

beforeEach(() => {
    spyOn(window.location, 'assign').mockImplementation(() => undefined)
})

afterEach(() => {
    cleanup()
    mock.restore()
    Reflect.deleteProperty(navigator, 'userAgent')
})

test('컴퓨터에서는 Mac 의 앱을 받고, iPhone 의 앱은 iPhone 에서 열라고 알린다', async () => {
    const calls = start([IOS, MACOS])
    const list = within(await screen.findByRole('list', { name: LIST_LABEL }))

    expect(list.getByText(/1\.0\.0 \(12\)/)).toBeTruthy()
    expect(list.getByText('iPhone의 Safari에서 이 화면을 열면 설치할 수 있습니다')).toBeTruthy()
    expect(list.queryByRole('button', { name: 'iPhone: 설치' })).toBeNull()

    fireEvent.click(list.getByRole('button', { name: 'Mac: 내려받기' }))
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith(FILE_URL))
    expect(calls.at(-1)).toMatchObject({ method: 'POST', path: '/api/memo/app/builds/macos/link' })
})

test('iPhone 에서는 설치를 묻는 주소를 연다', async () => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: IPHONE_AGENT })
    start([IOS])

    fireEvent.click(await screen.findByRole('button', { name: 'iPhone: 설치' }))
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith(INSTALL_URL))
    expect(screen.getByText('아직 올린 앱이 없습니다')).toBeTruthy()
})

test('관리자가 아니면 까닭을 보인다', async () => {
    start(null)
    expect(await screen.findByText('관리자만 앱을 설치할 수 있습니다.')).toBeTruthy()
})
