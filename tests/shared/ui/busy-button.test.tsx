import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { BusyButton } from '@shared/ui/busy-button'

const LABEL = '저장'
const BUSY_LABEL = '저장 중'

const renderButton = (props: Partial<ComponentProps<typeof BusyButton>> = {}) => {
    const [onClick, onSubmit] = [mock(), mock((event: Event) => event.preventDefault())]
    const { getByRole, container } = render(
        <form>
            <BusyButton isBusy={false} onClick={onClick} {...props}>
                {LABEL}
            </BusyButton>
        </form>,
    )
    container.querySelector('form')?.addEventListener('submit', onSubmit)
    return { onClick, onSubmit, getByRole }
}

describe('BusyButton', () => {
    test('처리 중에는 누름과 폼 제출을 막고 글자와 초점은 남긴다', () => {
        const { getByRole, onClick, onSubmit } = renderButton({ isBusy: true, busyLabel: BUSY_LABEL })
        const button = getByRole('button', { name: `${BUSY_LABEL} ${LABEL}` })

        button.focus()
        fireEvent.click(button)

        expect([onClick.mock.calls.length, onSubmit.mock.calls.length]).toEqual([0, 0])
        expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.hasAttribute('disabled')]).toEqual([
            'true',
            'true',
            false,
        ])
        expect(document.activeElement === button).toBe(true)
        expect(button.textContent).toBe(LABEL)
    })

    test('진행 이름이 없으면 회전 표시를 읽지 않는다', () => {
        expect(renderButton({ isBusy: true }).getByRole('button', { name: LABEL }).querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    })

    test('평소에는 눌리고 폼을 제출한다', () => {
        const { getByRole, onClick, onSubmit } = renderButton()
        const button = getByRole('button', { name: LABEL })

        fireEvent.click(button)

        expect([onClick.mock.calls.length, onSubmit.mock.calls.length]).toEqual([1, 1])
        expect(button.hasAttribute('aria-busy')).toBe(false)
    })

    test('다른 이유로 막으면 disabled 만 붙는다', () => {
        const button = renderButton({ disabled: true }).getByRole('button', { name: LABEL })

        expect([button.hasAttribute('disabled'), button.hasAttribute('aria-disabled')]).toEqual([true, false])
    })
})
