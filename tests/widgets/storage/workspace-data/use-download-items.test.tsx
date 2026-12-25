import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'
import * as downloadInFrameModule from '@shared/lib/download-in-frame'
import koMessages from '@shared/storage/messages/ko.json'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const [replace, downloadInFrame] = [mock(), mock()]

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace }) }))
mock.module('@shared/lib/download-in-frame', () => ({ ...downloadInFrameModule, downloadInFrame }))
mockNextIntl(koMessages)

const { showError } = setUpFakeToast()
const { useDownloadItems } = await import('@widgets/storage/workspace-data/use-download-items')

const files = [1, 2, 3].map((id) => ({ kind: 'asset' as const, data: createDriveAsset({ id }) }))
const folder = { kind: 'folder' as const, data: createDriveFolder() }

const stubDownloads = (responseById: Record<string, () => Response> = {}) =>
    stubHub(({ path }) => {
        const id = path.split('/').at(-2) ?? ''
        return responseById[id]?.() ?? createDataResponse({ url: `https://files.test/${id}`, name: `${id}.jpg`, expiresAt: null })
    })

const renderDownload = () => renderHook(() => useDownloadItems('u1'), { wrapper: createQueryWrapper(new QueryClient()) }).result.current

beforeEach(() => {
    window.history.replaceState(null, '', '/storage?folder=folder-1')
    replace.mockClear()
    downloadInFrame.mockClear()
})

afterEach(() => {
    mock.restore()
})

describe('useDownloadItems', () => {
    test('고른 파일을 순서대로 모두 받는다', async () => {
        stubDownloads()

        await renderDownload()(files)
        expect(downloadInFrame.mock.calls).toEqual([['https://files.test/1'], ['https://files.test/2'], ['https://files.test/3']])
        expect(showError).not.toHaveBeenCalled()
    })

    test('폴더가 섞여 있으면 알리고 파일만 받는다', async () => {
        const calls = stubDownloads()

        await renderDownload()([folder, files[0]])
        expect(showError.mock.calls).toEqual([['폴더는 내려받을 수 없습니다. 파일만 내려받습니다.']])
        expect(calls.map(({ path }) => path)).toEqual(['/api/drive/assets/1/download-url'])
    })

    test('하나가 실패하면 이유를 알리고 다음 파일을 이어서 받는다', async () => {
        stubDownloads({ 2: () => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', '없다') })

        await renderDownload()(files)
        expect(showError.mock.calls).toEqual([['파일을 찾을 수 없습니다.']])
        expect(downloadInFrame.mock.calls).toEqual([['https://files.test/1'], ['https://files.test/3']])
    })

    test('로그인이 풀렸으면 멈추고 보던 폴더로 돌아오는 로그인 화면을 연다', async () => {
        const calls = stubDownloads({ 1: () => createErrorResponse(401, 'UNAUTHORIZED', '인증이 필요합니다') })

        await renderDownload()(files)
        expect(calls).toHaveLength(1)
        expect(replace.mock.calls).toEqual([['/login?next=%2Fstorage%3Ffolder%3Dfolder-1']])
        expect(showError).not.toHaveBeenCalled()
    })
})
