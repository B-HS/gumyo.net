import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SettingsRow } from '@shared/ui/settings-row'

test('htmlFor 가 있으면 이름표가 입력을 가리키고 설명과 오류의 id 가 남는다', () => {
    render(
        <SettingsRow
            label='핸들'
            htmlFor='handle'
            description='주소에 쓰입니다'
            descriptionId='handle-hint'
            error='이미 있는 핸들입니다'
            errorId='handle-error'>
            <input id='handle' aria-describedby='handle-hint handle-error' />
        </SettingsRow>,
    )

    expect(screen.getByRole('textbox', { name: '핸들' }).id).toBe('handle')
    expect(document.getElementById('handle-hint')?.textContent).toBe('주소에 쓰입니다')
    expect(screen.getByRole('alert').id).toBe('handle-error')
    expect(screen.getByText('핸들').getAttribute('data-invalid')).toBe('true')
})

test('htmlFor 가 없으면 이름표는 묶음의 이름이 되는 글자다', () => {
    render(
        <SettingsRow label='권한' labelId='scope-label' isWide description='토큰마다 고릅니다' descriptionId='scope-hint'>
            <div role='group' aria-labelledby='scope-label' aria-describedby='scope-hint' />
        </SettingsRow>,
    )

    const label = screen.getByText('권한')

    expect(screen.getByRole('group', { name: '권한' }).getAttribute('aria-describedby')).toBe('scope-hint')
    expect(label.tagName).toBe('SPAN')
    expect(document.querySelectorAll('#scope-hint')).toHaveLength(1)
})
