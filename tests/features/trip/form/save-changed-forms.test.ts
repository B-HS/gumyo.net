import { expect, mock, test } from 'bun:test'
import { type RegisteredForm, saveChangedForms, type SaveResult } from '@features/trip/form/save-changed-forms'

const createForm = (id: string, isDirty: boolean, result: SaveResult = 'saved') =>
    ({
        id,
        label: id,
        isDirty,
        isInvalid: false,
        isBlocked: false,
        getIsDirty: () => isDirty,
        submit: mock(async () => result),
        reset: mock(),
    }) satisfies RegisteredForm

test('바뀐 폼만 저장한다', async () => {
    const forms = [createForm('flights', false), createForm('lodgings', true)]

    expect(await saveChangedForms(forms)).toEqual([])
    expect(forms.map(({ submit }) => submit.mock.calls.length)).toEqual([0, 1])
})

test('앞 폼이 끝난 뒤에 다음 폼을 저장하고, 실패해도 이어 간다', async () => {
    const steps: string[] = []
    const first = {
        ...createForm('flights', true),
        submit: async () => {
            steps.push('flights 시작')
            await Bun.sleep(1)
            steps.push('flights 끝')
            return 'failed' as const
        },
    }
    const second = {
        ...createForm('lodgings', true),
        submit: async () => {
            steps.push('lodgings 시작')
            return 'saved' as const
        },
    }

    expect(await saveChangedForms([first, second])).toEqual([{ id: 'flights', label: 'flights', result: 'failed' }])
    expect(steps).toEqual(['flights 시작', 'flights 끝', 'lodgings 시작'])
})
