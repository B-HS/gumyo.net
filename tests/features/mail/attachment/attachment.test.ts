import { describe, expect, spyOn, test } from 'bun:test'
import { createImageUrl, getVisibleAttachments, normalizeContentId, parseCidUrl } from '@features/mail/attachment/attachment'
import type { MailboxAttachment } from '@entities/mailbox/mailbox.schema'

const createAttachment = (overrides: Partial<MailboxAttachment>): MailboxAttachment => ({
    id: 1,
    filename: 'file',
    mimeType: 'image/png',
    sizeBytes: 100,
    isInline: true,
    contentId: null,
    assetId: null,
    assetFolderId: null,
    ...overrides,
})

describe('normalizeContentId', () => {
    test('꺾쇠·공백을 없애고 소문자로 맞춘다', () => {
        expect(normalizeContentId(' <Image001.PNG@01D> ')).toBe('image001.png@01d')
    })

    test('비었거나 없으면 null 을 돌려준다', () => {
        expect(normalizeContentId('')).toBeNull()
        expect(normalizeContentId('<>')).toBeNull()
        expect(normalizeContentId(null)).toBeNull()
        expect(normalizeContentId(undefined)).toBeNull()
    })
})

describe('parseCidUrl', () => {
    test('cid: URL 에서 URL 인코딩을 풀어 Content-ID 를 꺼낸다', () => {
        expect(parseCidUrl('CID:part1%40example.com')).toBe('part1@example.com')
    })

    test('cid: 가 아닌 URL 은 null 이다', () => {
        expect(parseCidUrl('https://example.com/a.png')).toBeNull()
        expect(parseCidUrl(null)).toBeNull()
    })
})

describe('getVisibleAttachments', () => {
    const html = '<p>hi</p><img src="cid:logo@x"><img src=\'cid:%3Cbanner%3E\'>'

    test('본문이 cid 로 참조하는 인라인 이미지만 목록에서 뺀다', () => {
        const attachments = [
            createAttachment({ id: 1, contentId: '<logo@x>' }),
            createAttachment({ id: 2, contentId: 'banner' }),
            createAttachment({ id: 3, contentId: 'unused@x' }),
        ]
        expect(getVisibleAttachments(attachments, html).map((a) => a.id)).toEqual([3])
    })

    test('Content-ID 가 없거나 빈 인라인 첨부는 보여 준다', () => {
        const attachments = [createAttachment({ id: 5, contentId: '' }), createAttachment({ id: 4, contentId: null })]
        expect(getVisibleAttachments(attachments, html).map((a) => a.id)).toEqual([5, 4])
    })

    test('참조되더라도 이미지가 아니면 본문에 그릴 수 없으므로 목록에 남긴다', () => {
        const attachments = [createAttachment({ id: 6, contentId: 'logo@x', mimeType: 'application/pdf' })]
        expect(getVisibleAttachments(attachments, html).map((a) => a.id)).toEqual([6])
    })

    test('본문이 없으면 모든 첨부를 보여 준다', () => {
        const attachments = [createAttachment({ id: 7, contentId: 'logo@x' })]
        expect(getVisibleAttachments(attachments, null).map((a) => a.id)).toEqual([7])
    })
})

describe('createImageUrl', () => {
    const readImageUrl = async (type: string) => {
        const createObjectUrlSpy = spyOn(URL, 'createObjectURL').mockReturnValue('blob:image')
        const url = await createImageUrl(new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type }))
        const blob = createObjectUrlSpy.mock.calls[0]?.[0]
        createObjectUrlSpy.mockRestore()
        return { url, blobType: blob instanceof Blob ? blob.type : null }
    }

    test.each(['image/png', 'image/jpeg', 'image/webp'])('래스터 그림은 blob 주소로 만든다: %s', async (type) => {
        expect(await readImageUrl(type)).toEqual({ url: 'blob:image', blobType: type })
    })

    test.each(['image/svg+xml', 'IMAGE/SVG+XML', 'image/svg+xml;charset=utf-8'])(
        'SVG 는 새 탭으로 열어도 앱의 출처가 아니게 data 주소로 만든다: %s',
        async (type) => {
            const { url, blobType } = await readImageUrl(type)
            expect(url).toStartWith('data:image/svg+xml')
            expect(blobType).toBeNull()
        },
    )

    test.each(['text/html', 'application/xhtml+xml', 'image/unknown+xml', ''])('그 밖의 형식은 문서로 열리지 않게 한다: %s', async (type) => {
        expect(await readImageUrl(type)).toEqual({ url: 'blob:image', blobType: 'application/octet-stream' })
    })
})
