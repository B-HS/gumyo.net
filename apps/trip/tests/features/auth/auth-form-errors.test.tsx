import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LoginForm } from '@/features/auth/login-form'
import { SignupForm } from '@/features/auth/signup-form'

const MESSAGE_KEY_PATTERN = /validation\./

const submitEmptyForm = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }))
    return (await screen.findAllByRole('alert')).map((alert) => alert.textContent ?? '')
}

afterEach(cleanup)

describe('인증 폼의 입력 오류', () => {
    test('로그인 폼은 번역한 문구를 보여 준다', async () => {
        render(<LoginForm onSubmit={async () => null} onSocialSubmit={async () => null} socialProviders={[]} isPending={false} />)
        const alerts = await submitEmptyForm('로그인')

        expect(alerts).toContain('이메일 또는 사용자명을 입력해 주세요.')
        expect(alerts.some((text) => MESSAGE_KEY_PATTERN.test(text))).toBe(false)
    })

    test('회원가입 폼은 모든 오류를 번역해 보여 준다', async () => {
        render(<SignupForm onSubmit={async () => null} isPending={false} />)
        const alerts = await submitEmptyForm('회원가입')

        expect(alerts.length).toBeGreaterThanOrEqual(5)
        expect(alerts.some((text) => MESSAGE_KEY_PATTERN.test(text))).toBe(false)
    })
})
