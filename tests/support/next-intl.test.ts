import { expect, test } from 'bun:test'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl({ metadata: { home: { description: "{count, number}일 '{name}'" } } })

const { useTranslations } = await import('next-intl')
const { getTranslations } = await import('next-intl/server')

test('실제 문법으로 치환하고 없는 문구는 오류다', async () => {
    const t = useTranslations('metadata.home')
    const serverT = await getTranslations({ locale: 'ko', namespace: 'metadata.home' })

    expect(t('description', { count: 1200 })).toBe('1,200일 {name}')
    expect(serverT('description', { count: 1200 })).toBe('1,200일 {name}')
    expect(() => useTranslations('metadata')('notFound.description')).toThrow('MISSING_MESSAGE')
})
