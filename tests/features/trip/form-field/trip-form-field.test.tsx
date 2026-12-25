import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { TripFieldError } = await import('@features/trip/form-field/trip-field-error')
const { TripFormField } = await import('@features/trip/form-field/trip-form-field')

const renderField = (props: { hint?: string; error?: string }) => {
    render(
        <TripFormField label='시작일' htmlFor='start-date' {...props}>
            {(control) => <input {...control} />}
        </TripFormField>,
    )
    return screen.getByRole('textbox', { name: '시작일' })
}

const getDescriptions = (control: HTMLElement) =>
    control
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent)

test('문구 키로 온 오류를 번역하고 도움말과 함께 입력칸에 잇는다', () => {
    const control = renderField({ hint: '여행의 첫날', error: 'validation.dateInvalid' })

    expect(control.getAttribute('aria-invalid')).toBe('true')
    expect(getDescriptions(control)).toEqual(['여행의 첫날', ko.validation.dateInvalid])
    expect(screen.getByRole('alert').textContent).toBe(ko.validation.dateInvalid)
})

test('오류와 도움말이 없으면 설명을 잇지 않는다', () => {
    const control = renderField({})

    expect([control.getAttribute('aria-invalid'), control.hasAttribute('aria-describedby')]).toEqual(['false', false])
    expect(screen.queryByRole('alert')).toBeNull()
})

test('오류 문구만 따로 보일 때도 번역하고, 없으면 아무것도 그리지 않는다', () => {
    const { container, rerender } = render(<TripFieldError message='validation.dateInvalid' />)
    expect(container.textContent).toBe(ko.validation.dateInvalid)

    rerender(<TripFieldError />)
    expect(container.childElementCount).toBe(0)
})
