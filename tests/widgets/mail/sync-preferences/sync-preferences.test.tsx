import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { AUTOSYNC_STORAGE_KEY } from '@entities/mailbox/mailbox-autosync-setting'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const replace = mock()

mock.module('@shared/mail/i18n/navigation', () => ({ useRouter: () => ({ replace }), usePathname: () => '/mail/settings' }))

const { SyncPreferences } = await import('@widgets/mail/sync-preferences/sync-preferences.client')

const renderPreferences = () =>
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME}>
            <SyncPreferences />
        </SiteProviders>,
        { wrapper: MailIntlWrapper },
    )

const select = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
    localStorage.clear()
    replace.mockReset()
})

describe('SyncPreferences', () => {
    test('동기화 간격을 저장하고 저장한 값을 보인다', () => {
        renderPreferences()
        expect(screen.getByLabelText('Auto-sync')).toMatchObject({ value: '2' })

        select('Auto-sync', '15')

        expect(localStorage.getItem(AUTOSYNC_STORAGE_KEY)).toBe('15')
        expect(screen.getByLabelText('Auto-sync')).toMatchObject({ value: '15' })
    })

    test('언어를 바꾸면 같은 화면의 다른 언어 주소로 간다', () => {
        renderPreferences()
        expect(Array.from(screen.getByLabelText('Language').children, ({ textContent }) => textContent)).toEqual(['한국어', 'English'])

        select('Language', 'ko')

        expect(replace.mock.calls).toEqual([['/mail/settings', { locale: 'ko' }]])
    })

    test('지금 테마를 보이고 고른 테마로 바꾼다', () => {
        localStorage.setItem(DEFAULT_SITE_THEME.storageKey, 'dark')
        renderPreferences()
        expect(screen.getByLabelText('Theme')).toMatchObject({ value: 'dark' })

        select('Theme', 'light')

        expect(localStorage.getItem(DEFAULT_SITE_THEME.storageKey)).toBe('light')
        expect(screen.getByLabelText('Theme')).toMatchObject({ value: 'light' })
    })

    test.each([
        ['Auto-sync', 'How often to check for new mail.'],
        ['Language', 'Display language.'],
        ['Theme', 'Light, dark, or match your system setting.'],
    ])('%s 칸은 설명과 이어져 있다', (label, description) => {
        renderPreferences()

        expect(document.getElementById(screen.getByLabelText(label).getAttribute('aria-describedby') ?? '')?.textContent).toBe(description)
    })
})
