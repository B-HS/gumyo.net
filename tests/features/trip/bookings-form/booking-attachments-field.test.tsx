import { beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import { FormProvider, useFieldArray, useForm } from 'react-hook-form'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { BookingInput } from '@entities/trip/trip/trip.validate'
import type { UploadedImage } from '@entities/upload/upload.api'
import type { BookingsFormInput, BookingsFormValues } from '@features/trip/form/trip-form.schema'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { BookingAttachmentsField } = await import('@features/trip/bookings-form/booking-attachments-field')

const UPLOADED_IMAGE = { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', url: 'https://cdn.example.com/photo.jpg' }
const TITLES = ['첫째 예매', '둘째 예매', '셋째 예매']

const { attachments } = ko.tripEditor
const uploadImage = mock<(file: File) => Promise<UploadedImage | null>>()

const createBooking = (title: string) => ({ title, attachments: [] }) satisfies BookingInput

const TestForm: FC = () => {
    'use no memo'
    const form = useForm<BookingsFormInput, unknown, BookingsFormValues>({ defaultValues: { items: TITLES.map(createBooking) } })
    const { fields, move, remove } = useFieldArray({ control: form.control, name: 'items', keyName: 'fieldKey' })

    return (
        <TooltipProvider>
            <FormProvider {...form}>
                {fields.map(({ fieldKey, title }, index) => (
                    <section key={fieldKey} aria-label={title}>
                        <button type='button' onClick={() => move(index, 0)}>
                            맨 위로
                        </button>
                        <button type='button' onClick={() => remove(index)}>
                            지우기
                        </button>
                        <BookingAttachmentsField bookingIndex={index} isUploadEnabled onUploadImage={uploadImage} />
                    </section>
                ))}
                <button type='button' onClick={() => showValues(form.getValues('items'))}>
                    값
                </button>
            </FormProvider>
        </TooltipProvider>
    )
}

const showValues = mock<(items: BookingInput[]) => void>()

const getBooking = (title: string) => within(screen.getByRole('region', { name: title }))

const press = (title: string, name: string) => fireEvent.click(getBooking(title).getByRole('button', { name }))

const startUpload = (title: string) => {
    const { promise, resolve } = Promise.withResolvers<UploadedImage>()
    uploadImage.mockReturnValueOnce(promise)
    const file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' })
    fireEvent.change(getBooking(title).getByLabelText(attachments.fileInput), { target: { files: [file] } })

    return () => act(async () => resolve(UPLOADED_IMAGE))
}

const getImageTitles = () => {
    fireEvent.click(screen.getByRole('button', { name: '값' }))
    const items = showValues.mock.calls.at(-1)?.[0] ?? []
    return items.map(({ title, attachments: rows = [] }) => [title, rows.map(({ url }) => url)])
}

beforeEach(() => {
    uploadImage.mockReset()
    showValues.mockReset()
})

test('올리는 동안 예매를 옮겨도 고른 예매에 붙는다', async () => {
    render(<TestForm />)
    const finishUpload = startUpload('셋째 예매')
    press('셋째 예매', '맨 위로')
    await finishUpload()

    expect(getImageTitles()).toEqual([
        ['셋째 예매', [UPLOADED_IMAGE.url]],
        ['첫째 예매', []],
        ['둘째 예매', []],
    ])
    expect(getBooking('셋째 예매').getByText('첨부 1')).toBeDefined()
})

test('올리는 동안 위의 예매를 지워도 고른 예매에 붙는다', async () => {
    render(<TestForm />)
    const finishUpload = startUpload('둘째 예매')
    press('첫째 예매', '지우기')
    await finishUpload()

    expect(getImageTitles()).toEqual([
        ['둘째 예매', [UPLOADED_IMAGE.url]],
        ['셋째 예매', []],
    ])
})

test('올리는 동안 그 예매를 지우면 다른 예매에 붙지 않는다', async () => {
    render(<TestForm />)
    const finishUpload = startUpload('둘째 예매')
    press('둘째 예매', '지우기')
    await finishUpload()

    expect(getImageTitles()).toEqual([
        ['첫째 예매', []],
        ['셋째 예매', []],
    ])
})
