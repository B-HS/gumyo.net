import { beforeAll, afterAll, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { TripBookingAttachment, TripBookingDetail } from '@entities/trip/trip/trip.type'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { BookingsPanel } = await import('@features/trip/trip-viewer/bookings-panel')

const STORAGE_BASE_URL = 'https://files.example.com/trip'
const originalEventTarget = globalThis.EventTarget

const createAttachment = (attachment: Pick<TripBookingAttachment, 'id' | 'kind' | 'url' | 'label'>): TripBookingAttachment => ({
    bookingId: 'train',
    sortOrder: 0,
    uploadId: null,
    createdBy: null,
    ...attachment,
})

const createBooking = (booking: Partial<TripBookingDetail> = {}): TripBookingDetail => ({
    id: 'train',
    tripId: 'trip',
    sortOrder: 0,
    title: '공항 열차',
    whenLabel: null,
    priority: 'p1',
    linkLabel: null,
    linkUrl: null,
    actionNote: null,
    planStatus: null,
    attachments: [],
    ...booking,
})

const renderPanel = (booking: Partial<TripBookingDetail>, props: { isCheckable?: boolean; onToggle?: (id: string, checked: boolean) => void } = {}) =>
    render(
        <BookingsPanel
            bookings={[createBooking(booking)]}
            bookingNote={null}
            checkedIds={[]}
            isCheckable={false}
            storageBaseUrl={STORAGE_BASE_URL}
            {...props}
        />,
    )

beforeAll(() => {
    globalThis.EventTarget = window.EventTarget
})

afterAll(() => {
    globalThis.EventTarget = originalEventTarget
})

test('체크할 수 있으면 제목을 눌러도 완료 표시가 바뀐다', () => {
    const handleToggle = mock((id: string, checked: boolean) => [id, checked])
    renderPanel({}, { isCheckable: true, onToggle: handleToggle })
    fireEvent.click(screen.getByText('공항 열차'))

    expect(handleToggle.mock.calls).toEqual([['train', true]])
})

test('체크할 수 없으면 제목은 이름표가 아니라 h3 다', () => {
    renderPanel({})

    expect(screen.getByRole('heading', { level: 3, name: '공항 열차' })).toBeDefined()
    expect(screen.queryByRole('checkbox')).toBeNull()
})

test('웹 주소가 아닌 링크와 첨부는 글자로만 보인다', () => {
    const { container } = renderPanel({
        linkLabel: '예매하기',
        linkUrl: 'javascript:alert(1)',
        attachments: [
            createAttachment({ id: 'link', kind: 'link', url: 'data:text/html,x', label: '확인서' }),
            createAttachment({ id: 'image', kind: 'image', url: 'javascript:alert(2)', label: '승차권' }),
        ],
    })

    expect(['예매하기', '확인서', '승차권'].every((text) => screen.getByText(text))).toBe(true)
    expect(container.querySelectorAll('a, img')).toHaveLength(0)
})

test('우리 저장소의 그림만 줄여 받고 바깥 그림은 원본 주소로 보인다', () => {
    const storedUrl = `${STORAGE_BASE_URL}/uploads/seat.webp`
    const outsideUrl = 'https://images.example.org/map.png'
    const { container } = renderPanel({
        attachments: [
            createAttachment({ id: 'stored', kind: 'image', url: storedUrl, label: '좌석' }),
            createAttachment({ id: 'outside', kind: 'image', url: outsideUrl, label: null }),
        ],
    })
    const sources = [...container.querySelectorAll('img')].map((image) => image.getAttribute('src'))

    expect(sources[0]).toContain(`/_next/image?url=${encodeURIComponent(storedUrl)}`)
    expect(sources[1]).toBe(outsideUrl)
    expect(screen.getByRole('button', { name: '예매 첨부 이미지 크게 보기' })).toBeDefined()
})
