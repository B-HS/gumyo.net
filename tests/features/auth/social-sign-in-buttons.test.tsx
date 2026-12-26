import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { SocialSignInButtons, type SocialSignInButtonsProps } from '@features/auth/social-sign-in-buttons'

const LABELS = { providers: { github: 'GitHub로 계속하기', google: 'Google로 계속하기' }, pending: '이동하는 중' }

const renderButtons = (props: Partial<SocialSignInButtonsProps> = {}) => {
    const onSignIn = mock()
    const view = render(
        <SocialSignInButtons
            providers={['github', 'google']}
            pendingProvider={null}
            labels={LABELS}
            emphasis='default'
            onSignIn={onSignIn}
            {...props}
        />,
    )
    return { ...view, onSignIn }
}

test('누른 제공자를 넘긴다', () => {
    const { onSignIn } = renderButtons()

    fireEvent.click(screen.getByRole('button', { name: LABELS.providers.google }))

    expect(onSignIn.mock.calls).toEqual([['google']])
})

test('이동하는 동안 모든 버튼이 눌리지 않고 누른 버튼만 진행 이름을 가지며 초점을 지킨다', () => {
    const { onSignIn } = renderButtons({ pendingProvider: 'github' })
    const pending = screen.getByRole('button', { name: `${LABELS.pending} ${LABELS.providers.github}` })
    const other = screen.getByRole('button', { name: LABELS.providers.google })

    pending.focus()
    fireEvent.click(pending)
    fireEvent.click(other)

    expect(onSignIn).not.toHaveBeenCalled()
    expect(document.activeElement === pending).toBe(true)
    expect([pending.getAttribute('aria-busy'), pending.hasAttribute('disabled')]).toEqual(['true', false])
    expect([other.hasAttribute('aria-busy'), other.hasAttribute('disabled')]).toEqual([false, true])
})

test('다른 방법으로 로그인하는 동안 모두 잠그고, 이동하던 버튼은 초점을 받을 수 있게 둔다', () => {
    const { onSignIn, rerender } = renderButtons({ isLocked: true })
    const buttons = screen.getAllByRole('button')
    buttons.forEach((button) => fireEvent.click(button))
    expect(onSignIn).not.toHaveBeenCalled()
    expect(buttons.map((button) => button.hasAttribute('disabled'))).toEqual([true, true])

    rerender(
        <SocialSignInButtons
            providers={['github', 'google']}
            pendingProvider='github'
            labels={LABELS}
            emphasis='default'
            isLocked
            onSignIn={onSignIn}
        />,
    )
    expect(buttons.map((button) => button.hasAttribute('disabled'))).toEqual([false, true])
})

test('풀리면 다시 누를 수 있다', () => {
    const { onSignIn, rerender } = renderButtons({ pendingProvider: 'github' })
    rerender(<SocialSignInButtons providers={['github']} pendingProvider={null} labels={LABELS} emphasis='default' onSignIn={onSignIn} />)

    fireEvent.click(screen.getByRole('button', { name: LABELS.providers.github }))

    expect(onSignIn.mock.calls).toEqual([['github']])
})

test('제공자가 없으면 그리지 않고 함께 놓은 버튼만 남긴다', () => {
    const { container, rerender } = renderButtons({ providers: [] })
    expect(container.childElementCount).toBe(0)

    rerender(
        <SocialSignInButtons providers={[]} pendingProvider={null} labels={LABELS} emphasis='default' onSignIn={() => {}}>
            <a href='/'>돌아가기</a>
        </SocialSignInButtons>,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('link', { name: '돌아가기' })).toBeDefined()
})
