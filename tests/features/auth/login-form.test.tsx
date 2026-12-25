import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { z } from 'zod'
import { LoginForm, type LoginFormProps } from '@features/auth/login-form'

const LABELS = {
    identifier: '이메일 또는 사용자명',
    identifierPlaceholder: 'trip@example.com',
    password: '비밀번호',
    showPassword: '비밀번호 보기',
    hidePassword: '비밀번호 숨기기',
    submit: '로그인',
    submitting: '로그인 중',
    signInFailed: '로그인하지 못했습니다',
}
const SCHEMA = z.object({
    identifier: z.string().trim().min(1, '이메일 또는 사용자명을 입력해 주세요.'),
    password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다.'),
})
const VALUES = { identifier: 'haneul', password: 'sample-password' }
const SERVER_ERROR = '사용자명 또는 비밀번호가 올바르지 않습니다.'

const onSubmit = mock()

const createForm = (props: Partial<LoginFormProps> = {}) => (
    <LoginForm schema={SCHEMA} identifierType='text' labels={LABELS} errorMessage={null} isPending={false} onSubmit={onSubmit} {...props} />
)

const readIdentifier = () => screen.getByRole<HTMLInputElement>('textbox', { name: LABELS.identifier })
const readPassword = () => screen.getByLabelText<HTMLInputElement>(LABELS.password)
const readDescription = (input: HTMLElement) =>
    (input.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent)

const fill = ({ identifier, password }: typeof VALUES) => {
    fireEvent.change(readIdentifier(), { target: { value: identifier } })
    fireEvent.change(readPassword(), { target: { value: password } })
}

const submit = async () => {
    const form = readIdentifier().form
    await act(async () => form?.requestSubmit())
}

describe('LoginForm', () => {
    test('스키마를 거친 값을 넘긴다', async () => {
        onSubmit.mockClear()
        render(createForm())
        fill({ ...VALUES, identifier: '  haneul ' })

        fireEvent.click(screen.getByRole('button', { name: LABELS.submit }))

        await waitFor(() => expect(onSubmit.mock.calls).toEqual([[VALUES]]))
    })

    test('입력 오류는 칸마다 문구로 이어지고 첫 칸에 초점이 간다. 오류가 없으면 잇지 않는다', async () => {
        onSubmit.mockClear()
        render(createForm())
        expect([readIdentifier(), readPassword()].map((input) => input.hasAttribute('aria-describedby'))).toEqual([false, false])

        await submit()
        await screen.findAllByRole('alert')

        expect(readDescription(readIdentifier())).toEqual(['이메일 또는 사용자명을 입력해 주세요.'])
        expect(readDescription(readPassword())).toEqual(['비밀번호는 8자 이상이어야 합니다.'])
        expect(readIdentifier().getAttribute('aria-invalid')).toBe('true')
        expect(document.activeElement === readIdentifier()).toBe(true)
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('서버 오류는 제목과 이유가 함께 읽히고 두 칸에 이어진다. 다시 보내는 동안에는 보이지 않는다', () => {
        const { rerender } = render(createForm({ errorMessage: SERVER_ERROR }))
        const alert = `${LABELS.signInFailed}${SERVER_ERROR}`
        expect(screen.getByRole('alert').textContent).toBe(alert)
        expect([readIdentifier(), readPassword()].map(readDescription)).toEqual([[alert], [alert]])

        rerender(createForm({ errorMessage: SERVER_ERROR, isPending: true }))
        expect(screen.queryByRole('alert')).toBeNull()
        expect(readIdentifier().hasAttribute('aria-describedby')).toBe(false)
    })

    test('처리 중에는 버튼과 Enter 로 다시 보내지 않고 글자를 남긴다', async () => {
        onSubmit.mockClear()
        const { rerender } = render(createForm())
        fill(VALUES)
        rerender(createForm({ isPending: true }))
        const button = screen.getByRole('button', { name: `${LABELS.submitting} ${LABELS.submit}` })

        fireEvent.click(button)
        await submit()

        expect(onSubmit).not.toHaveBeenCalled()
        expect(button.textContent).toBe(LABELS.submit)
        expect(button.getAttribute('aria-busy')).toBe('true')
    })

    test('다른 방법으로 로그인하는 동안에는 버튼을 끄고 Enter 로도 보내지 않는다', async () => {
        onSubmit.mockClear()
        const { rerender } = render(createForm({ isLocked: true }))
        fill(VALUES)
        const button = screen.getByRole('button', { name: LABELS.submit })
        expect([button.hasAttribute('disabled'), button.hasAttribute('aria-busy')]).toEqual([true, false])

        await submit()
        expect(onSubmit).not.toHaveBeenCalled()

        rerender(createForm())
        await submit()
        await waitFor(() => expect(onSubmit.mock.calls).toEqual([[VALUES]]))
    })

    test('비밀번호 보기는 이름만 바꾸고 폼을 제출하지 않는다', async () => {
        onSubmit.mockClear()
        render(createForm())
        fill(VALUES)

        await act(async () => fireEvent.click(screen.getByRole('button', { name: LABELS.showPassword })))

        expect([readPassword().type, readPassword().value]).toEqual(['text', VALUES.password])
        expect(screen.getByRole('button', { name: LABELS.hidePassword })).toBeDefined()
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('비밀번호 관리자가 알아볼 속성을 주고, 스크립트보다 먼저 제출해도 값을 주소에 싣지 않는다', () => {
        const { rerender } = render(createForm())
        expect([readIdentifier().type, readIdentifier().autocomplete, readPassword().autocomplete]).toEqual(['text', 'username', 'current-password'])
        expect(readIdentifier().form?.getAttribute('method')).toBe('post')

        rerender(createForm({ identifierType: 'email' }))
        expect([readIdentifier().type, readIdentifier().autocomplete]).toEqual(['email', 'email'])
    })
})
