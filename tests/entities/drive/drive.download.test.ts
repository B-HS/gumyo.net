import { afterEach, beforeEach, expect, jest, mock, spyOn, test } from 'bun:test'
import { downloadAsset } from '@entities/drive/drive.download'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const SIGNED_URL = 'https://files.test/photo.jpg?signature=1'
const HUB_FILE_URL = 'http://localhost:9999/api/drive/assets/43/download'

const getFrameUrls = () => [...document.querySelectorAll('iframe')].map((frame) => frame.getAttribute('src'))

const respondWithUrl = (url: string, expiresAt: string | null = null) => createDataResponse({ url, name: '사진 1.jpg', expiresAt })

beforeEach(() => {
    jest.useFakeTimers()
    spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
    jest.runAllTimers()
    jest.useRealTimers()
    mock.restore()
})

test('내려받기 전용 주소만 묻고 링크 없이 iframe 에서 연다', async () => {
    const calls = stubHub(() => respondWithUrl(SIGNED_URL, '2026-12-25T00:05:00.000Z'))

    await downloadAsset(42)
    expect(calls.map(({ method, path }) => [method, path])).toEqual([['GET', '/api/drive/assets/42/download-url']])
    expect(getFrameUrls()).toEqual([SIGNED_URL])
    expect(document.querySelector('a')).toBeNull()
})

test('이어서 받은 파일은 저마다 iframe 을 쓰고 hub 가 직접 보내는 주소도 연다', async () => {
    stubHub(({ path }) => respondWithUrl(path.includes('/43/') ? HUB_FILE_URL : SIGNED_URL))

    await downloadAsset(42)
    await downloadAsset(43)
    expect(getFrameUrls()).toEqual([SIGNED_URL, HUB_FILE_URL])
})

test.each([
    [404, 'DRIVE_ASSET_NOT_FOUND'],
    [500, 'DRIVE_ALL_TIERS_FAILED'],
    [502, 'DRIVE_L3_DOWNLOAD_FAILED'],
])('hub 가 %d 로 거절하면 iframe 을 만들지 않고 오류를 던진다', async (status, code) => {
    stubHub(() => createErrorResponse(status, code, '받을 수 없습니다'))

    await expect(downloadAsset(42)).rejects.toMatchObject({ code })
    expect(getFrameUrls()).toEqual([])
})
