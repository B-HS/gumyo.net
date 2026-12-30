import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import type { Drawing } from '@features/memo/drawing/drawing'
import { createMarkedPicture, readMarkedPicture } from '@features/memo/drawing/marked-picture'
import { fitCrop, moveCrop, resizeCrop, turnCrop, WHOLE } from '@features/memo/picture-edit/crop'

const PICTURE = 2
const HALF = { left: 0.25, top: 0.25, right: 0.75, bottom: 0.75 }

describe('자를 자리', () => {
    test('비율을 고르면 가운데에 가장 크게 놓인다', () => {
        expect(fitCrop(1, PICTURE)).toEqual({ left: 0.25, top: 0, right: 0.75, bottom: 1 })
        expect(fitCrop(null, PICTURE)).toEqual(WHOLE)
    })

    test('밖으로 나가지 않는다', () => {
        expect(moveCrop(HALF, 0.5, -0.1)).toEqual({ left: 0.5, top: 0.15, right: 1, bottom: 0.65 })
        expect(resizeCrop(HALF, 'e', 0.9, 0, null, PICTURE)).toEqual({ ...HALF, right: 1 })
        expect(resizeCrop(HALF, 'n', 0, 0.9, null, PICTURE).top).toBeCloseTo(0.71)
    })

    test('비율이 있으면 모서리를 끌어도 그 비율이다', () => {
        const square = resizeCrop(fitCrop(1, PICTURE), 'se', -0.1, 0, 1, PICTURE)
        expect(((square.right - square.left) * PICTURE) / (square.bottom - square.top)).toBeCloseTo(1)
        expect([square.left, square.top]).toEqual([0.25, 0])
    })

    test('네 번 돌리면 제자리다', () => {
        const crop = { left: 0.1, top: 0.2, right: 0.5, bottom: 0.9 }
        const turned = [1, 2, 3, 4].reduce(turnCrop, crop)
        expect(turned.left).toBeCloseTo(crop.left)
        expect(turned.bottom).toBeCloseTo(crop.bottom)
    })
})

describe('사진에 그린 것', () => {
    const original = new Blob(['original'], { type: 'image/jpeg' })
    const photo = Object.assign(document.createElement('img'), {})
    const drawing: Drawing = { width: 1000, height: 500, items: [{ type: 'text', text: '여기', color: 'red', size: 40, x: 10, y: 20 }] }
    const toBlob = spyOn(HTMLCanvasElement.prototype, 'toBlob')

    afterEach(() => toBlob.mockReset())

    test('원래 사진과 그린 것을 사진 뒤에 붙여 두고 다시 읽는다', async () => {
        toBlob.mockImplementation((callback, type) => callback(new Blob(['drawn on'], { type })))
        const picture = await createMarkedPicture(original, photo, drawing, new Map())
        expect(picture.type).toBe('image/jpeg')
        expect(await picture.slice(0, 8).text()).toBe('drawn on')

        const marked = await readMarkedPicture(picture)
        expect(marked?.drawing).toEqual(drawing)
        expect(await marked?.original.text()).toBe('original')
    })

    test('모두 지우면 원래 사진이고, 다른 사진에는 붙은 것이 없다', async () => {
        expect(await createMarkedPicture(original, photo, { ...drawing, items: [] }, new Map())).toBe(original)
        expect(await readMarkedPicture(original)).toBeNull()
        expect(await readMarkedPicture(new Blob(['a']))).toBeNull()
    })
})
