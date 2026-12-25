import { expect, test } from 'bun:test'
import { zodResolver } from '@hookform/resolvers/zod'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SiteProfileSectionEditor } from '@features/site-settings-form/site-profile-section-editor.client'
import { siteSettingsFormSchema, type SiteSettingsFormValues, toSiteSettingsFormValues } from '@features/site-settings-form/site-settings-form.schema'
import { SITE_SETTINGS, SITE_SETTINGS_LABELS } from '@tests/support/site-settings-form'

const ProfileSample: FC = () => {
    const { control, handleSubmit } = useForm<SiteSettingsFormValues>({
        resolver: zodResolver(siteSettingsFormSchema),
        defaultValues: toSiteSettingsFormValues(SITE_SETTINGS),
        shouldFocusError: false,
    })
    const startedOn = useWatch({ control, name: 'profile.startedOn' })

    return (
        <>
            <SiteProfileSectionEditor control={control} labels={SITE_SETTINGS_LABELS.profile} errorLabels={SITE_SETTINGS_LABELS.errors} />
            <button type='button' onClick={handleSubmit(() => undefined)}>
                검사
            </button>
            <output>{String(startedOn)}</output>
        </>
    )
}

const getInput = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const readDescription = (input: HTMLInputElement) =>
    input
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent)

test('설명을 늘 잇고 오류가 생기면 오류를 먼저 읽는다', async () => {
    render(<ProfileSample />)
    const input = getInput('핸들')
    expect(readDescription(input)).toEqual(['핸들 설명'])

    fireEvent.change(input, { target: { value: 'x'.repeat(51) } })
    fireEvent.click(screen.getByRole('button', { name: '검사' }))
    await waitFor(() => expect(readDescription(input)).toEqual(['50자까지 쓸 수 있습니다', '핸들 설명']))
    expect(input.getAttribute('aria-invalid')).toBe('true')

    await act(async () => fireEvent.change(input, { target: { value: '@sky' } }))
    expect([readDescription(input), input.getAttribute('aria-invalid')]).toEqual([['핸들 설명'], null])
})

test('시작일은 비울 수 있고 비우면 값이 null 이다', () => {
    render(<ProfileSample />)
    const clearButton = screen.getByRole<HTMLButtonElement>('button', { name: '시작일 비우기' })
    fireEvent.click(clearButton)

    expect([screen.getByRole('status').textContent, clearButton.disabled]).toEqual(['null', true])
})
