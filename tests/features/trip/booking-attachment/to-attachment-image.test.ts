import { expect, test } from 'bun:test'
import { toAttachmentImage } from '@features/trip/booking-attachment/to-attachment-image'

const OPTIONS = { storageBaseUrl: 'https://files.example.com/trip/', fallbackName: '첨부 이미지' }
const STORED_URL = 'https://files.example.com/trip/uploads/ticket.webp'

const convert = (url: string, label: string | null = '승차권') => toAttachmentImage({ id: 'ticket', url, label }, OPTIONS)

test('우리 저장소의 그림만 줄인 그림을 받는다', () => {
    const { url, name, thumbnail } = convert(STORED_URL)

    expect([url, name]).toEqual([STORED_URL, '승차권'])
    expect(thumbnail?.src).toContain(`/_next/image?url=${encodeURIComponent(STORED_URL)}`)
    expect(thumbnail?.srcSet).toContain('256w')
})

test.each([
    'https://images.example.org/ticket.png',
    'https://files.example.com/trip-other/ticket.png',
    'https://files.example.com/trip/../other/ticket.png',
    'https://files.example.com.example.org/trip/ticket.png',
    `${STORED_URL}?size=large`,
    'ticket.png',
])('바깥 그림 %s 는 원본 주소만 받는다', (url) => {
    expect(convert(url)).toEqual({ id: 'ticket', url, name: '승차권', thumbnail: undefined })
})

test('저장소 주소가 없으면 원본을 보인다', () => {
    expect(toAttachmentImage({ id: 'ticket', url: STORED_URL, label: null }, { ...OPTIONS, storageBaseUrl: null }).thumbnail).toBeUndefined()
})

test('이름이 없으면 기본 이름을 쓴다', () => {
    expect([null, ''].map((label) => convert(STORED_URL, label).name)).toEqual(['첨부 이미지', '첨부 이미지'])
})
