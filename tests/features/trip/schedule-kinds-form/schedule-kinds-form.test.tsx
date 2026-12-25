import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { ScheduleKindInput, ScheduleKindsSaveValues } from '@entities/trip/trip/trip.validate'
import { SCHEDULE_KIND_MAX_COUNT } from '@shared/trip/constants/trip'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { ScheduleKindsForm } = await import('@features/trip/schedule-kinds-form/schedule-kinds-form')
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')

const { kinds: labels } = ko.tripEditor
const PLANNED_ID = '3f1a2b6c-4d5e-4f70-8a9b-0c1d2e3f4a5b'
const CONFIRMED_ID = '8c7d6e5f-4a3b-4c2d-9e8f-1a2b3c4d5e6f'
const TARGET_ID = '5b4a3f2e-1d0c-4b9a-8f7e-6d5c4b3a2f1e'
const NEW_ID = '55555555-5555-4555-8555-555555555555'

const DEFAULT_VALUES = [
    { id: PLANNED_ID, key: 'planned', label: '계획', legendLabel: '계획 일정', colorToken: 'muted', bufferLabel: '마지막 10분 여유' },
    { id: CONFIRMED_ID, key: 'confirmed', label: '확정 시각', legendLabel: '항공편·공식 셔틀', colorToken: 'success', bufferLabel: null },
    { id: TARGET_ID, key: 'target', label: '예매 목표', legendLabel: '예매 목표·미확정', colorToken: 'warning', bufferLabel: null },
] satisfies ScheduleKindInput[]

const saveKinds = mock<(values: ScheduleKindsSaveValues) => Promise<ScheduleKindInput[]>>()

const TestScreen: FC<{ defaultValues?: ScheduleKindInput[]; usageByKindId?: Record<string, number> }> = ({
    defaultValues = DEFAULT_VALUES,
    usageByKindId = {},
}) => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <ScheduleKindsForm defaultValues={defaultValues} usageByKindId={usageByKindId} onSubmit={saveKinds} />
                <button type='button' onClick={scope.reset}>
                    scope reset
                </button>
            </FormScope>
        </TooltipProvider>
    )
}

const getNames = () => screen.getAllByLabelText<HTMLInputElement>(labels.name).map(({ value }) => value)

const typeLast = (label: string, value: string) => fireEvent.change(screen.getAllByLabelText(label).at(-1)!, { target: { value } })

const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

const openDelete = async (index: number) => {
    fireEvent.click(screen.getAllByRole('button', { name: labels.remove })[index]!)
    return within(await screen.findByRole('alertdialog'))
}

const confirmDelete = async (dialog: Awaited<ReturnType<typeof openDelete>>) => {
    fireEvent.click(dialog.getByRole('button', { name: labels.delete }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
}

const getLastSaved = () => saveKinds.mock.calls.at(-1)?.[0]

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    saveKinds.mockReset().mockImplementation(async ({ kinds }) => kinds.map((kind) => ({ ...kind, id: kind.id ?? NEW_ID })))
})

test('기존 종류와 색 점을 보여 주고 바뀐 것이 없으면 저장하지 않는다', async () => {
    render(<TestScreen />)
    await save()

    expect(getNames()).toEqual(['계획', '확정 시각', '예매 목표'])
    const trigger = screen.getAllByLabelText(labels.color, { selector: 'button' })[1]!
    expect(trigger.textContent).toBe(labels.colors.success)
    expect(trigger.querySelector('.bg-success')?.parentElement?.className).toContain('flex')
    expect(saveKinds).not.toHaveBeenCalled()
})

test('추가한 종류를 저장하고 다시 고쳐 저장하면 받은 id 를 함께 보낸다', async () => {
    render(<TestScreen />)
    fireEvent.click(screen.getByRole('button', { name: labels.add }))
    typeLast(labels.name, '예비')
    typeLast(labels.legend, '예비 일정')
    await save()

    expect(getLastSaved()?.replacements).toEqual({})
    expect(getLastSaved()?.kinds.at(3)).toMatchObject({ label: '예비', legendLabel: '예비 일정', colorToken: 'muted', bufferLabel: null })
    expect(getLastSaved()?.kinds.at(3)?.id).toBeUndefined()

    typeLast(labels.name, '예비 2')
    await save()

    expect(getLastSaved()?.kinds.at(3)).toMatchObject({ id: NEW_ID, label: '예비 2' })
})

test('쓰는 종류를 지우면 고른 대체 종류를 함께 보낸다', async () => {
    render(<TestScreen usageByKindId={{ [PLANNED_ID]: 4 }} />)
    const dialog = await openDelete(0)

    expect(dialog.getByRole('heading', { name: '“계획” 종류 삭제' })).toBeDefined()
    expect(dialog.getByText(labels.deleteUsed.replace('{count}', '4'))).toBeDefined()
    fireEvent.change(dialog.getByLabelText(labels.replacement), { target: { value: TARGET_ID } })
    await confirmDelete(dialog)
    await save()

    expect(getLastSaved()?.kinds.map(({ id }) => id)).toEqual([CONFIRMED_ID, TARGET_ID])
    expect(getLastSaved()?.replacements).toEqual({ [PLANNED_ID]: TARGET_ID })
})

test('대체한 종류를 이어서 지우면 다시 묻고 두 종류를 모두 새 종류로 바꾼다', async () => {
    render(<TestScreen usageByKindId={{ [PLANNED_ID]: 4 }} />)
    await confirmDelete(await openDelete(0))
    const dialog = await openDelete(0)

    expect(dialog.getByText(labels.usedAfterReplace.replace('{count}', '4'))).toBeDefined()
    await confirmDelete(dialog)
    await save()

    expect(getLastSaved()?.kinds.map(({ id }) => id)).toEqual([TARGET_ID])
    expect(getLastSaved()?.replacements).toEqual({ [PLANNED_ID]: TARGET_ID, [CONFIRMED_ID]: TARGET_ID })
    expect(screen.queryByRole('button', { name: labels.remove })).toBeNull()
})

test('삭제를 되돌린 뒤 저장하면 대체를 보내지 않는다', async () => {
    render(<TestScreen usageByKindId={{ [PLANNED_ID]: 4 }} />)
    await confirmDelete(await openDelete(0))
    fireEvent.click(screen.getByRole('button', { name: 'scope reset' }))
    expect(getNames()).toHaveLength(DEFAULT_VALUES.length)
    typeLast(labels.name, '예매')
    await save()

    expect(getLastSaved()?.kinds).toHaveLength(DEFAULT_VALUES.length)
    expect(getLastSaved()?.replacements).toEqual({})
})

test('대신할 저장된 종류가 없으면 지우지 않고 이유를 알린다', async () => {
    render(<TestScreen defaultValues={DEFAULT_VALUES.slice(0, 1)} usageByKindId={{ [PLANNED_ID]: 1 }} />)
    fireEvent.click(screen.getByRole('button', { name: labels.add }))
    const dialog = await openDelete(0)
    fireEvent.click(dialog.getByRole('button', { name: labels.delete }))

    expect(dialog.getByRole('alert').textContent).toBe(ko.error.replacementKindRequired)
    expect(screen.getAllByLabelText(labels.name, { selector: 'input' })).toHaveLength(2)
})

test('종류가 너무 많으면 목록 오류를 알린다', async () => {
    const kinds = Array.from({ length: SCHEDULE_KIND_MAX_COUNT }, (_, index) => ({
        ...DEFAULT_VALUES[1]!,
        id: crypto.randomUUID(),
        key: `kind-${index}`,
    }))
    render(<TestScreen defaultValues={kinds} />)
    fireEvent.click(screen.getByRole('button', { name: labels.add }))
    typeLast(labels.name, '예비')
    typeLast(labels.legend, '예비 일정')
    await save()

    expect(screen.getByRole('alert').textContent).toBe(ko.validation.kindsMax)
    expect(saveKinds).not.toHaveBeenCalled()
})
