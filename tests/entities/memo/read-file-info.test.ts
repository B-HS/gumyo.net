import { afterEach, expect, mock, test } from 'bun:test'
import { readFileInfo } from '@entities/memo/file/read-file-info'

const originalCreateImageBitmap = globalThis.createImageBitmap

afterEach(() => {
    Object.assign(globalThis, { createImageBitmap: originalCreateImageBitmap })
})

test('사진의 크기를 읽는다', async () => {
    Object.assign(globalThis, { createImageBitmap: mock(async () => ({ width: 640, height: 480, close: () => undefined })) })
    expect(await readFileInfo(new File(['1'], 'photo.png', { type: 'image/png' }))).toEqual({
        kind: 'image',
        name: 'photo.png',
        mimeType: 'image/png',
        sizeBytes: 1,
        width: 640,
        height: 480,
        durationMs: null,
    })
})

test('열지 못하는 사진은 크기가 없다', async () => {
    Object.assign(globalThis, { createImageBitmap: mock(() => Promise.reject(new Error('unknown format'))) })
    expect(await readFileInfo(new File(['1'], 'photo.heic', { type: 'image/heic' }))).toMatchObject({ kind: 'image', width: null })
})

test('모르는 파일은 파일로 두고, 정해 준 종류를 따른다', async () => {
    expect(await readFileInfo(new File(['1'], 'notes'))).toMatchObject({ kind: 'file', mimeType: null })
    expect(await readFileInfo(new File(['1'], 'a.json', { type: 'application/json' }), 'drawing')).toMatchObject({ kind: 'drawing' })
})

test('긴 이름은 확장자를 남기고 줄인다', async () => {
    const { name } = await readFileInfo(new File(['1'], `${'가'.repeat(300)}.pdf`, { type: 'application/pdf' }))
    expect(name).toHaveLength(255)
    expect(name).toEndWith('.pdf')
})
