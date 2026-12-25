import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, renderHook } from '@testing-library/react'
import { useLocale, useTimeZone, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { ClientLocaleProvider } from '@shared/i18n/client-locale-provider'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import { type Locale, LOCALES } from '@shared/i18n/locale'
import { useSetLocale } from '@shared/i18n/use-set-locale'

const TIME_ZONE = 'UTC'
const CATALOGS = { ko: { ui: COMMON_MESSAGES.ko }, ja: { ui: COMMON_MESSAGES.ja }, en: { ui: COMMON_MESSAGES.en } }

const Screen: FC = () => {
    const [uploadCount, setUploadCount] = useState(0)
    const t = useTranslations('ui')
    const locale = useLocale()
    const timeZone = useTimeZone()
    const setLocale = useSetLocale()

    return (
        <>
            <output>{[locale, t('save'), timeZone, uploadCount].join(' ')}</output>
            <button onClick={() => setUploadCount(uploadCount + 1)}>올리기</button>
            {LOCALES.map((item) => (
                <button key={item} onClick={() => setLocale(item)}>
                    {item}
                </button>
            ))}
        </>
    )
}

const renderScreen = (initialLocale: Locale) => {
    const onLocaleChange = mock()
    const { getByRole } = render(
        <ClientLocaleProvider initialLocale={initialLocale} catalogs={CATALOGS} timeZone={TIME_ZONE} onLocaleChange={onLocaleChange}>
            <Screen />
        </ClientLocaleProvider>,
    )

    return {
        onLocaleChange,
        readScreen: () => getByRole('status').textContent,
        press: (name: string) => fireEvent.click(getByRole('button', { name })),
    }
}

beforeEach(() => {
    document.documentElement.lang = ''
})

describe('ClientLocaleProvider', () => {
    test('처음 언어로 그리고 부르는 쪽에 알리지 않는다', () => {
        const { onLocaleChange, readScreen } = renderScreen('ja')

        expect(readScreen()).toBe('ja 保存 UTC 0')
        expect(document.documentElement.lang).toBe('ja')
        expect(onLocaleChange).not.toHaveBeenCalled()
    })

    test('언어를 바꾸면 문구와 lang 이 바뀌고 화면의 상태는 남는다', () => {
        const { onLocaleChange, readScreen, press } = renderScreen('ko')

        press('올리기')
        press('en')

        expect(readScreen()).toBe('en Save UTC 1')
        expect(document.documentElement.lang).toBe('en')
        expect(onLocaleChange.mock.calls).toEqual([['en']])
    })
})

test('provider 밖에서 useSetLocale 을 부르면 이유를 알 수 있는 오류가 난다', () => {
    expect(() => renderHook(useSetLocale)).toThrow('useSetLocale 은 ClientLocaleProvider 안에서만 쓴다')
})
