import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { CommentForm } from '@features/comment/comment-form'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

const LABELS = {
    field: '댓글',
    placeholder: '댓글을 입력해 주세요.',
    submit: '등록',
    submitting: '등록 중',
    cancel: '취소',
    required: '댓글을 입력하세요',
    tooLong: '댓글은 {max}자까지 쓸 수 있습니다',
    count: '글자 수',
}
const MAX_LENGTH = 20
const DRAFT = '두 시간이면 충분합니다.'

const getField = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: LABELS.field })
const getSubmit = () => screen.getByRole<HTMLButtonElement>('button', { name: /등록$/ })
const getDescription = () => document.getElementById(getField().getAttribute('aria-describedby') ?? '')?.textContent
const type = (value: string) => fireEvent.change(getField(), { target: { value } })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const submitForm = async () => {
    const isDefaultKept = await act(async () => fireEvent.submit(getField()))
    expect(isDefaultKept).toBe(false)
}

const renderForm = (props: Partial<ComponentProps<typeof CommentForm>> = {}) => {
    const onSubmit = mock<(body: string) => Promise<boolean>>(async () => true)
    render(<CommentForm id='comment-create' labels={LABELS} maxLength={MAX_LENGTH} onSubmit={onSubmit} {...props} />)
    return onSubmit
}

const createPendingSave = () => {
    const { promise, resolve } = Promise.withResolvers<boolean>()
    return { onSubmit: mock<(body: string) => Promise<boolean>>(() => promise), finish: (isSaved: boolean) => act(async () => resolve(isSaved)) }
}

describe('CommentForm', () => {
    test('비었거나 공백뿐이면 등록이 잠긴다', () => {
        renderForm()
        expect(getSubmit().disabled).toBe(true)

        type('   ')
        expect(getSubmit().disabled).toBe(true)

        type(DRAFT)
        expect(getSubmit().disabled).toBe(false)
    })

    test('앞뒤 공백을 지워 보내고 저장하면 비운다', async () => {
        const onSubmit = renderForm()
        type(`  ${DRAFT}  `)
        await press(getSubmit())

        expect(onSubmit.mock.calls).toEqual([[DRAFT]])
        expect(getField().value).toBe('')
        expect(screen.queryByRole('alert')).toBeNull()
    })

    test('키보드로 등록하면 초점이 비운 입력칸으로 가고, 저장하지 못하면 버튼에 남는다', async () => {
        const onSubmit = mock(async () => onSubmit.mock.calls.length > 1)
        renderForm({ onSubmit })
        type(DRAFT)
        focusByKeyboard(getSubmit())
        await press(getSubmit())
        expect(document.activeElement === getSubmit()).toBe(true)

        await press(getSubmit())
        expect([getField().value, document.activeElement === getField()]).toEqual(['', true])
    })

    test('저장하지 못하면 쓴 글을 남긴다', async () => {
        renderForm({ onSubmit: async () => false })
        type(DRAFT)
        await press(getSubmit())

        expect(getField().value).toBe(DRAFT)
        expect(getSubmit().disabled).toBe(false)
    })

    test('취소가 있는 폼은 저장해도 비우지 않는다', async () => {
        const onCancel = mock()
        renderForm({ defaultValue: DRAFT, onCancel })
        await press(getSubmit())
        expect(getField().value).toBe(DRAFT)

        await press(screen.getByRole('button', { name: LABELS.cancel }))
        expect(onCancel).toHaveBeenCalledTimes(1)
    })

    test('한도를 넘으면 자르지 않고 이유를 보이며 잠근다', async () => {
        const onSubmit = renderForm({ defaultValue: '가'.repeat(MAX_LENGTH + 1) })

        expect(getField().value).toHaveLength(MAX_LENGTH + 1)
        expect([getField().getAttribute('aria-invalid'), getDescription()]).toEqual(['true', `댓글은 ${MAX_LENGTH}자까지 쓸 수 있습니다`])
        expect(getSubmit().disabled).toBe(true)

        await submitForm()
        expect(onSubmit).not.toHaveBeenCalled()

        type('가'.repeat(MAX_LENGTH))
        expect([getField().getAttribute('aria-invalid'), getField().hasAttribute('aria-describedby')]).toEqual(['false', false])
    })

    test('빈 채로 보내면 이유를 보이고 쓰기 시작하면 지운다', async () => {
        const onSubmit = renderForm()
        await submitForm()

        expect(getDescription()).toBe(LABELS.required)
        expect(document.activeElement === getField()).toBe(true)
        expect(onSubmit).not.toHaveBeenCalled()

        type(DRAFT)
        expect(screen.queryByRole('alert')).toBeNull()
    })

    test('서버가 거절한 이유는 입력에 이어지지만 입력이 틀렸다고 하지 않는다', () => {
        renderForm({ defaultValue: DRAFT, submitError: '잠시 뒤 다시 시도해 주세요.' })

        expect([getField().getAttribute('aria-invalid'), getDescription()]).toEqual(['false', '잠시 뒤 다시 시도해 주세요.'])
    })

    test('저장하는 동안 입력, 취소, 선택 항목이 잠기고 두 번 보내지 않는다', async () => {
        const { onSubmit, finish } = createPendingSave()
        const options = (isSubmitting: boolean) => <input type='checkbox' aria-label='비밀 댓글' disabled={isSubmitting} />
        renderForm({ defaultValue: DRAFT, onSubmit, options, onCancel: mock() })
        const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: '비밀 댓글' })
        const cancel = screen.getByRole<HTMLButtonElement>('button', { name: LABELS.cancel })
        await press(getSubmit())

        expect([getField().readOnly, checkbox.disabled, cancel.disabled]).toEqual([true, true, true])
        expect([getSubmit().getAttribute('aria-disabled'), getSubmit().textContent]).toEqual(['true', LABELS.submit])
        expect(screen.getByRole('status', { name: LABELS.submitting })).toBeDefined()

        await press(getSubmit())
        await submitForm()
        expect(onSubmit).toHaveBeenCalledTimes(1)

        await finish(false)
        expect([getField().readOnly, checkbox.disabled, cancel.disabled]).toEqual([false, false, false])
    })

    test('버튼으로 연 폼은 입력칸에서 시작한다', () => {
        renderForm({ isAutoFocused: true })

        expect(document.activeElement === getField()).toBe(true)
    })
})
