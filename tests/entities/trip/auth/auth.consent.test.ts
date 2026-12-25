import { beforeEach, expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const findUsers = mock(async (): Promise<{ id: string }[]> => [{ id: 'user-1' }])
const updateRows = mock<(change: { set: object }) => Promise<void>>(async () => {})
const saveRows = mock<(rows: unknown) => { onDuplicateKeyUpdate: typeof updateRows }>(() => ({ onDuplicateKeyUpdate: updateRows }))
void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({
        select: () => ({ from: () => ({ where: () => ({ limit: findUsers }) }) }),
        insert: () => ({ values: saveRows }),
    }),
}))

const { recordSocialConsents, recordUserConsents, validateConsentVersions } = await import('@entities/trip/auth/auth.consent')
const { PRIVACY_VERSION, TERMS_VERSION } = await import('@shared/trip/constants/legal')

const VERSIONS = { terms: TERMS_VERSION, privacy: PRIVACY_VERSION }

beforeEach(() => {
    saveRows.mockClear()
    updateRows.mockClear()
})

test('지금 버전만 받는다', () => {
    expect(() => validateConsentVersions(VERSIONS)).not.toThrow()
    expect(() => validateConsentVersions({ ...VERSIONS, terms: '2026-01-01' })).toThrow('CONSENT_VERSION_MISMATCH')
    expect(() => validateConsentVersions({ ...VERSIONS, privacy: '2026-01-01' })).toThrow('CONSENT_VERSION_MISMATCH')
})

test('두 문서의 동의를 저장한다', async () => {
    await recordUserConsents('user-1', VERSIONS)

    expect(saveRows.mock.calls[0]?.[0]).toMatchObject([
        { userId: 'user-1', document: 'terms', version: TERMS_VERSION },
        { userId: 'user-1', document: 'privacy', version: PRIVACY_VERSION },
    ])
})

test('이미 쓰는 이메일이라 만들지 않은 계정에는 저장하지 않는다', async () => {
    findUsers.mockResolvedValueOnce([])
    await recordUserConsents('made-up-user', VERSIONS)

    expect(saveRows).not.toHaveBeenCalled()
})

test('소셜 로그인의 동의는 지금 버전으로 저장하고 전에 동의한 시각을 바꾸지 않는다', async () => {
    await recordSocialConsents('user-1')

    expect(saveRows.mock.calls[0]?.[0]).toEqual([
        { userId: 'user-1', document: 'terms', version: TERMS_VERSION },
        { userId: 'user-1', document: 'privacy', version: PRIVACY_VERSION },
    ])
    expect(updateRows.mock.calls).toEqual([[{ set: { userId: 'user-1' } }]])
})
