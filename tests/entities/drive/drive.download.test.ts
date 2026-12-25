import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { downloadAsset } from '@entities/drive/drive.download'
import { createDriveAsset } from '@tests/support/create-drive-item'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const clicked: { href: string; download: string }[] = []

const respondWithUrl = (url: string) => () =>
    createDataResponse({ ...createDriveAsset({ originalName: '사진 1.jpg' }), fileHash: 'hash', lastViewedAt: null, url })

beforeEach(() => {
    clicked.length = 0
    spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push({ href: this.href, download: this.download })
    })
})

afterEach(() => {
    mock.restore()
})

test('서명한 주소를 원래 이름으로 내려받는다', async () => {
    const calls = stubHub(respondWithUrl('https://files.test/photo.jpg?signature=1'))

    await downloadAsset(42)
    expect(calls.map(({ path }) => path)).toEqual(['/api/drive/assets/42'])
    expect(clicked).toEqual([{ href: 'https://files.test/photo.jpg?signature=1', download: '사진 1.jpg' }])
})

test('hub 가 직접 보내는 파일은 현재 사이트가 아니라 hub 주소에서 받는다', async () => {
    stubHub(respondWithUrl('/api/drive/assets/42/download'))

    await downloadAsset(42)
    expect(clicked.map(({ href }) => href)).toEqual(['http://localhost:9999/api/drive/assets/42/download'])
})

test('상세 조회가 실패하면 내려받지 않고 오류를 던진다', async () => {
    stubHub(() => createErrorResponse(404, 'DRIVE_ASSET_NOT_FOUND', '파일을 찾을 수 없습니다'))

    await expect(downloadAsset(42)).rejects.toMatchObject({ code: 'DRIVE_ASSET_NOT_FOUND' })
    expect(clicked).toEqual([])
})
