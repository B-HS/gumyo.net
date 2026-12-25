import { expect, mock, test } from 'bun:test'
import { type FC, useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { DEFAULT_DISPLAY_PREFERENCES } from '@shared/iidx-rank/constants/display'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { DisplaySettings } = await import('@features/iidx-rank/display-settings/display-settings')

const SettingsCase: FC<{ onSave: (input: DisplayPreferencesInput) => void }> = ({ onSave }) => {
    const [value, setValue] = useState<DisplayPreferencesInput>(DEFAULT_DISPLAY_PREFERENCES)
    const [isSaving, setIsSaving] = useState(false)

    const handleSave = (input: DisplayPreferencesInput) => {
        setValue(input)
        setIsSaving(true)
        onSave(input)
    }

    return <DisplaySettings value={value} isLoading={false} isSaving={isSaving} isAuthenticated onPreview={setValue} onSave={handleSave} />
}

test('저장하는 동안에도 슬라이더의 초점이 남고 화살표마다 저장한다', () => {
    const onSave = mock()
    render(<SettingsCase onSave={onSave} />)
    const slider = screen.getByRole('slider', { name: ko.display.logoOpacity })
    slider.focus()

    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(screen.getByRole('status').textContent).toBe(ko.display.saving)
    fireEvent.keyDown(slider, { key: 'ArrowRight' })

    expect(document.activeElement).toBe(slider)
    expect(onSave.mock.calls).toEqual([[{ versionDisplay: 'logo', logoOpacity: 15 }], [{ versionDisplay: 'logo', logoOpacity: 20 }]])
})

test('시리즈명을 고르면 저장하고 불투명도를 숨긴다', () => {
    const onSave = mock()
    render(<SettingsCase onSave={onSave} />)

    fireEvent.click(screen.getByRole('radio', { name: ko.display.seriesTitle }))

    expect(screen.getByRole('radiogroup', { name: ko.display.versionDisplay })).toBeTruthy()
    expect(onSave.mock.calls).toEqual([[{ versionDisplay: 'title', logoOpacity: 10 }]])
    expect(screen.queryByRole('slider')).toBeNull()
})

test('불러오는 동안 이름과 값은 보이고 조작할 칸은 없다', () => {
    render(
        <DisplaySettings value={DEFAULT_DISPLAY_PREFERENCES} isLoading isSaving={false} isAuthenticated={false} onPreview={mock()} onSave={mock()} />,
    )

    expect(screen.getByText(ko.display.logoOpacity)).toBeTruthy()
    expect(screen.getByText('10%')).toBeTruthy()
    expect(screen.queryByRole('slider')).toBeNull()
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe(ko.display.loading)
})
