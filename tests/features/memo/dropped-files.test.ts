import { expect, test } from 'bun:test'
import { readTransferredFiles } from '@features/memo/attachment/dropped-files'

const FILE = new File(['content'], 'photo.png', { type: 'image/png' })

const createTransfer = (files: File[], html = '') => {
    const transfer = new DataTransfer()
    files.forEach((file) => transfer.items.add(file))
    if (html !== '') transfer.setData('text/html', html)
    return transfer
}

test.each([
    ['파일만 있으면 파일이다', '', 1],
    ['그림뿐인 HTML 은 파일이다', '<img src="https://example.com/photo.png">', 1],
    ['표에서 복사한 것은 글이다', '<table><tr><td>항목</td></tr></table>', 0],
])('%s', (_name, html, count) => {
    expect(readTransferredFiles(createTransfer([FILE], html))).toHaveLength(count)
})

test('아무것도 없으면 비어 있다', () => {
    expect(readTransferredFiles(null)).toEqual([])
})
