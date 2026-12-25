import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { LodgingInput, LodgingValues } from '@entities/trip/trip/trip.validate'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { LodgingsForm } = await import('@features/trip/lodgings-form/lodgings-form')
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')

const { lodgings } = ko.tripEditor
const SAVED_ID = '11111111-1111-4111-8111-111111111111'
const LODGING = {
    name: '난바 호텔',
    nameLocal: null,
    address: null,
    accessNote: null,
    checkIn: '15:00',
    checkOut: null,
    url: null,
    note: null,
} satisfies LodgingInput

const saveLodgings = mock<(values: LodgingValues[]) => Promise<LodgingInput[]>>()

const TestScreen: FC<{ defaultValues: LodgingInput[] }> = ({ defaultValues }) => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <LodgingsForm defaultValues={defaultValues} onSubmit={saveLodgings} />
            </FormScope>
        </TooltipProvider>
    )
}

const getField = (label: string) => screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' })

const type = (label: string, value: string) => fireEvent.change(getField(label), { target: { value } })

const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    saveLodgings.mockReset().mockImplementation(async (values) => values.map((value) => ({ ...value, id: value.id ?? SAVED_ID })))
})

test('새 숙소를 저장하고 다시 고쳐 저장하면 받은 id 를 함께 보낸다', async () => {
    render(<TestScreen defaultValues={[]} />)
    expect(screen.getByText(lodgings.empty)).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: lodgings.add }))
    type(lodgings.name, '난바 호텔')
    type(lodgings.checkIn, '15:00')
    type(lodgings.address, ' ')
    await save()

    expect(saveLodgings.mock.calls).toEqual([[[LODGING]]])

    type(lodgings.note, '짐 보관')
    await save()
    expect(saveLodgings.mock.calls.at(1)).toEqual([[{ ...LODGING, id: SAVED_ID, note: '짐 보관' }]])
})

test('틀린 링크는 저장하지 않고 그 칸에 알린다', async () => {
    render(<TestScreen defaultValues={[LODGING]} />)
    type(lodgings.link, 'javascript:alert(1)')
    await save()

    expect(saveLodgings).not.toHaveBeenCalled()
    expect(getField(lodgings.link).getAttribute('aria-invalid')).toBe('true')
})

test('숙소를 지우면 빈 목록을 저장한다', async () => {
    render(<TestScreen defaultValues={[LODGING]} />)
    fireEvent.click(screen.getByRole('button', { name: lodgings.remove }))
    await save()

    expect(saveLodgings.mock.calls).toEqual([[[]]])
    expect(screen.getByText(lodgings.empty)).toBeDefined()
})
