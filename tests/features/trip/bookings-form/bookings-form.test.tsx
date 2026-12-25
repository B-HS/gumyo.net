import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { BookingInput, BookingValues } from '@entities/trip/trip/trip.validate'
import type { UploadedImage } from '@entities/upload/upload.api'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { BookingsForm } = await import('@features/trip/bookings-form/bookings-form')
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')

const { bookings, attachments } = ko.tripEditor
const BOOKING_ID = '11111111-1111-4111-8111-111111111111'
const ATTACHMENT_ID = '22222222-2222-4222-8222-222222222222'
const BOOKING_TITLE = '키린 코베공장'
const UPLOADED_IMAGE = { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', url: 'https://cdn.example.com/uploads/booking/2026/photo.jpg' }

const saveBookings = mock<(values: BookingValues[]) => Promise<BookingInput[]>>()
const uploadImage = mock<(file: File) => Promise<UploadedImage | null>>()

const TestScreen: FC<{ defaultValues?: BookingInput[]; isUploadEnabled?: boolean }> = ({ defaultValues = [], isUploadEnabled = true }) => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <BookingsForm defaultValues={defaultValues} isUploadEnabled={isUploadEnabled} onUploadImage={uploadImage} onSubmit={saveBookings} />
            </FormScope>
        </TooltipProvider>
    )
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

const addBooking = () => {
    press(bookings.add)
    type(bookings.item, BOOKING_TITLE)
}

const pickImage = () =>
    fireEvent.change(screen.getByLabelText(attachments.fileInput), {
        target: { files: [new File(['image'], 'photo.jpg', { type: 'image/jpeg' })] },
    })

const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

const getLastSaved = () => saveBookings.mock.calls.at(-1)?.[0]

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    uploadImage.mockReset().mockResolvedValue(UPLOADED_IMAGE)
    saveBookings.mockReset().mockImplementation(async (values) =>
        values.map((booking) => ({
            ...booking,
            id: booking.id ?? BOOKING_ID,
            attachments: booking.attachments.map((attachment) => ({ ...attachment, id: attachment.id ?? ATTACHMENT_ID })),
        })),
    )
})

test('예매가 없으면 빈 상태를, 추가하면 첨부 개수를 보인다', () => {
    render(<TestScreen />)
    expect(screen.getByText(bookings.empty)).toBeDefined()

    addBooking()
    expect(screen.queryByText(bookings.empty)).toBeNull()
    expect(screen.getByText('첨부 0')).toBeDefined()
})

test('새 예매와 링크 첨부를 저장하고 다시 고쳐 저장하면 받은 id 를 함께 보낸다', async () => {
    render(<TestScreen />)
    addBooking()
    press(attachments.addLink)
    type(attachments.label, '예매 확인 메일')
    type(attachments.url, 'https://ticket.example.com')
    await save()

    expect(getLastSaved()).toEqual([
        {
            title: BOOKING_TITLE,
            whenLabel: null,
            priority: 'p2',
            linkLabel: null,
            linkUrl: null,
            actionNote: null,
            planStatus: null,
            attachments: [{ kind: 'link', url: 'https://ticket.example.com', label: '예매 확인 메일', uploadId: null }],
        },
    ])

    type(bookings.item, '유니버설 스튜디오')
    await save()
    expect(saveBookings).toHaveBeenCalledTimes(2)
    expect(getLastSaved()).toMatchObject([
        { id: BOOKING_ID, title: '유니버설 스튜디오', attachments: [{ id: ATTACHMENT_ID, label: '예매 확인 메일' }] },
    ])
})

test('http 가 아닌 첨부 주소는 그 칸에 알리고 저장하지 않는다', async () => {
    render(<TestScreen />)
    addBooking()
    press(attachments.addLink)
    type(attachments.url, 'javascript:alert(1)')
    await save()

    const field = screen.getByLabelText(attachments.url)
    expect(saveBookings).not.toHaveBeenCalled()
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe(ko.validation.attachmentUrlInvalid)
})

test('올린 그림을 원본 링크와 함께 보이고 저장한다', async () => {
    render(<TestScreen />)
    addBooking()
    pickImage()

    const link = await screen.findByRole('link', { name: new RegExp(attachments.imageUrl) })
    expect(link.getAttribute('href')).toBe(UPLOADED_IMAGE.url)

    await save()
    expect(getLastSaved()?.[0]?.attachments).toEqual([{ kind: 'image', url: UPLOADED_IMAGE.url, label: null, uploadId: UPLOADED_IMAGE.id }])
})

test('그림을 올리는 동안 저장을 막고, 끝나면 그림까지 저장한다', async () => {
    const { promise, resolve } = Promise.withResolvers<UploadedImage>()
    uploadImage.mockReturnValue(promise)
    render(<TestScreen />)
    addBooking()
    pickImage()
    await save()
    expect(saveBookings).not.toHaveBeenCalled()

    await act(async () => resolve(UPLOADED_IMAGE))
    await save()
    expect(getLastSaved()?.[0]?.attachments).toHaveLength(1)
})

test('거절된 그림은 붙지 않고 저장을 다시 푼다', async () => {
    uploadImage.mockResolvedValue(null)
    render(<TestScreen />)
    addBooking()
    await act(async () => void pickImage())
    await save()

    expect(getLastSaved()?.[0]?.attachments).toEqual([])
})

test('저장소가 없으면 그림 올리기만 막고 안내한다', () => {
    render(<TestScreen isUploadEnabled={false} />)
    addBooking()

    expect(screen.getByRole<HTMLButtonElement>('button', { name: attachments.uploadImage }).disabled).toBe(true)
    expect(screen.getByText(attachments.uploadDisabled)).toBeDefined()
    press(attachments.addLink)
    expect(screen.getByLabelText(attachments.url)).toBeDefined()
})

test('첨부를 지우면 개수가 줄고 저장에서 빠진다', async () => {
    render(<TestScreen />)
    addBooking()
    press(attachments.addLink)
    expect(screen.getByText('첨부 1')).toBeDefined()

    press(attachments.remove)
    await waitFor(() => expect(screen.getByText('첨부 0')).toBeDefined())
    await save()
    expect(getLastSaved()?.[0]?.attachments).toEqual([])
})

test('저장이 실패하면 입력이 남는다', async () => {
    saveBookings.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    render(<TestScreen />)
    addBooking()
    await save()

    expect(saveBookings).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText<HTMLInputElement>(bookings.item).value).toBe(BOOKING_TITLE)
})
