import { afterEach, beforeEach, describe, expect, jest, spyOn, test } from 'bun:test'
import { downloadBlob, downloadUrl } from '@shared/lib/download-blob'

const OBJECT_URL = 'blob:http://localhost:3000/file'
const REVOKE_DELAY_MS = 1000

const createObjectURL = spyOn(URL, 'createObjectURL')
const revokeObjectURL = spyOn(URL, 'revokeObjectURL')
const click = spyOn(HTMLAnchorElement.prototype, 'click')

const clicked: { href: string; download: string; isConnected: boolean }[] = []

beforeEach(() => {
    jest.useFakeTimers()
    createObjectURL.mockReturnValue(OBJECT_URL)
    revokeObjectURL.mockReturnValue(undefined)
    click.mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push({ href: this.href, download: this.download, isConnected: this.isConnected })
    })
})

afterEach(() => {
    jest.useRealTimers()
    clicked.length = 0
    ;[createObjectURL, revokeObjectURL, click].forEach((spy) => spy.mockReset())
})

describe('downloadBlob', () => {
    test('문서에 붙인 링크를 누르고 뗀 뒤 1초가 지나서 주소를 해제한다', () => {
        const blob = new Blob(['내용'], { type: 'text/plain' })
        downloadBlob(blob, '파일.txt')

        expect(createObjectURL).toHaveBeenCalledWith(blob)
        expect(clicked).toEqual([{ href: OBJECT_URL, download: '파일.txt', isConnected: true }])
        expect(document.querySelector('a')).toBeNull()

        jest.advanceTimersByTime(REVOKE_DELAY_MS - 1)
        expect(revokeObjectURL).not.toHaveBeenCalled()

        jest.advanceTimersByTime(1)
        expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL)
    })
})

describe('downloadUrl', () => {
    test('이미 있는 주소는 해제하지 않는다', () => {
        downloadUrl('https://files.example.test/a?signature=1', '사진.png')
        jest.advanceTimersByTime(REVOKE_DELAY_MS)

        expect(clicked).toEqual([{ href: 'https://files.example.test/a?signature=1', download: '사진.png', isConnected: true }])
        expect(revokeObjectURL).not.toHaveBeenCalled()
    })
})
