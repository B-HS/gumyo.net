import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { mockNextIntl } from '@tests/support/next-intl'
import { type LegalDocument, PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import enMessages from '@shared/trip/messages/en.json'
import jaMessages from '@shared/trip/messages/ja.json'
import koMessages from '@shared/trip/messages/ko.json'

const MESSAGES = { ko: koMessages, en: enMessages, ja: jaMessages }

const renderDocument = async (kind: LegalDocument, locale: keyof typeof MESSAGES = 'ko') => {
    mockNextIntl(MESSAGES[locale], locale)
    const { TripLegalDocument } = await import('@widgets/trip/legal/trip-legal-document')
    return render(<TripLegalDocument kind={kind} />)
}

const formatVersion = (version: string, locale: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(version))

describe('TripLegalDocument', () => {
    test.each([
        ['terms', '서비스 이용약관', TERMS_VERSION],
        ['privacy', '개인정보 처리방침', PRIVACY_VERSION],
    ] as const)('%s 문서에 제목과 문단 6개, 동의 버전의 시행일이 나온다', async (kind, title, version) => {
        const { container } = await renderDocument(kind)

        expect(screen.getByRole('article', { name: title })).toBeTruthy()
        expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy()
        expect(container.querySelectorAll('[data-slot="prose"] p')).toHaveLength(6)
        expect(container.querySelector('time')?.getAttribute('datetime')).toBe(version)
    })

    test.each([
        ['ko', '시행일:'],
        ['en', 'Effective date:'],
        ['ja', '施行日:'],
    ] as const)('%s 화면의 시행일을 그 언어로 적는다', async (locale, label) => {
        const { container } = await renderDocument('terms', locale)

        expect(container.querySelector('time')?.parentElement?.textContent).toBe(`${label}${formatVersion(TERMS_VERSION, locale)}`)
    })
})
