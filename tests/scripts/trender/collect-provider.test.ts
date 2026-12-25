import { expect, test } from 'bun:test'
import type { IngestItem } from '@scripts/trender/batch'
import { collectProvider } from '@scripts/trender/collect-provider'
import { TemporaryFetchError } from '@scripts/trender/http'
import type { CollectedItem, Provider } from '@scripts/trender/provider.type'
import { type Webhook, WebhookError } from '@scripts/trender/webhook'

const MS_PER_HOUR = 60 * 60 * 1000
const HOURS_PER_DAY = 24

const fromNow = (hours: number) => new Date(Date.now() + hours * MS_PER_HOUR).toISOString()

const createItem = (name: string, fields: Partial<CollectedItem> = {}): CollectedItem => ({
    url: `https://example.com/${name}`,
    titleOriginal: name,
    lang: 'ko',
    publishedAt: fromNow(-1),
    summary: '요약',
    content: '본문',
    ...fields,
})

const createProvider = (items: CollectedItem[], fetchBody?: Provider['fetchBody']): Provider => ({
    id: 'sample',
    name: '시험',
    lang: 'ko',
    list: async () => items,
    fetchBody,
})

const createStubWebhook = ({ stored = [], rejectAhead = false }: { stored?: string[]; rejectAhead?: boolean } = {}) => {
    const sent: (readonly IngestItem[])[] = []
    const webhook: Webhook = {
        findMissingUrls: async (urls) => urls.filter((url) => !stored.includes(url)),
        sendItems: async (_, items) => {
            sent.push(items)
            const rejected = items.flatMap(({ publishedAt }, index) =>
                rejectAhead && publishedAt !== null && Date.parse(publishedAt) > Date.now() ? [{ index, field: 'publishedAt' }] : [],
            )
            return { inserted: items.length - rejected.length, skipped: 0, rejected }
        },
    }
    return { webhook, sent, getTitles: () => sent.flat().map(({ titleOriginal }) => titleOriginal) }
}

test('같은 주소, 14일 지난 글, 저장된 글을 빼고 발행 시각이 없는 글은 남긴다', async () => {
    const { webhook, getTitles } = createStubWebhook({ stored: ['https://example.com/stored'] })
    const items = [
        createItem('new'),
        createItem('again', { url: ' https://example.com/new\n' }),
        createItem('old', { publishedAt: fromNow(-15 * HOURS_PER_DAY) }),
        createItem('recent', { publishedAt: fromNow(-13 * HOURS_PER_DAY) }),
        createItem('stored'),
        createItem('undated', { publishedAt: null }),
    ]
    expect(await collectProvider(createProvider(items), webhook)).toMatchObject({ found: 6, fresh: 3, inserted: 3, error: null })
    expect(getTitles()).toEqual(['new', 'recent', 'undated'])
})

test('15개를 고르고 발행 시각이 미래인 글은 맨 뒤로 미룬다', async () => {
    const { webhook, getTitles } = createStubWebhook()
    const ahead = Array.from({ length: 15 }, (_, index) => createItem(`ahead-${index}`, { publishedAt: fromNow(9) }))
    const normal = Array.from({ length: 14 }, (_, index) => createItem(`normal-${index}`))
    expect(await collectProvider(createProvider([...ahead, ...normal]), webhook)).toMatchObject({ fresh: 29, inserted: 15 })
    expect(getTitles()).toEqual([...normal.map(({ titleOriginal }) => titleOriginal), 'ahead-0'])
})

test('미래인 글만 있으면 그 글을 보내고, 모두 거절되면 실패다', async () => {
    const { webhook, getTitles } = createStubWebhook({ rejectAhead: true })
    const ahead = createItem('ahead', { publishedAt: fromNow(9) })
    expect(await collectProvider(createProvider([ahead]), webhook)).toMatchObject({
        inserted: 0,
        rejectedFields: ['publishedAt'],
        error: '보낸 글이 모두 거절됐다',
    })
    expect(getTitles()).toEqual(['ahead'])

    const mixed = createProvider([ahead, createItem('normal')])
    expect(await collectProvider(mixed, webhook)).toMatchObject({ inserted: 1, rejectedFields: ['publishedAt'], error: null })
})

test('새 글이 없으면 빈 배열을 한 번 보낸다', async () => {
    const { webhook, sent } = createStubWebhook({ stored: ['https://example.com/stored'] })
    expect(await collectProvider(createProvider([createItem('stored')]), webhook)).toMatchObject({ fresh: 0, error: null })
    expect(sent).toEqual([[]])
})

test('본문 자리를 못 찾거나 읽지 못하면 요약으로 대신하고 그 수를 센다', async () => {
    const { webhook, sent } = createStubWebhook()
    const items = ['found', 'missing', 'broken'].map((name) => createItem(name, { content: null }))
    const provider = createProvider(items, async ({ titleOriginal }) => {
        if (titleOriginal === 'broken') throw new Error('응답 403')
        return titleOriginal === 'found' ? '<p><a href="/b">본문</a></p>' : null
    })
    expect(await collectProvider(provider, webhook)).toMatchObject({ missingBodyCount: 2, error: null })
    expect(sent.flat().map(({ contentOriginal }) => contentOriginal)).toEqual(['<p><a href="https://example.com/b">본문</a></p>', '요약', '요약'])
})

test('피드를 읽지 못하면 hub 를 부르지 않는다', async () => {
    const { webhook, sent } = createStubWebhook()
    const provider = {
        ...createProvider([]),
        list: async () => {
            throw new Error('피드가 아니다')
        },
    }
    expect(await collectProvider(provider, webhook)).toMatchObject({ error: '피드가 아니다', isSetupFailure: false })
    expect(sent).toEqual([])
})

test('서명이 틀린 것은 설정의 실패로 나눈다', async () => {
    const { webhook } = createStubWebhook()
    const findMissingUrls = async () => {
        throw new WebhookError('hub 응답 401', { isSetupFailure: true })
    }
    expect(await collectProvider(createProvider([createItem('a')]), { ...webhook, findMissingUrls })).toMatchObject({ isSetupFailure: true })
})

test('hub 없이 실행하면 본문 길이만 센다', async () => {
    const items = [createItem('a'), createItem('b', { content: null, summary: null })]
    expect(await collectProvider(createProvider(items), null)).toMatchObject({ found: 2, fresh: 2, inserted: 0, bodyLengths: [2, 0] })
})

test('일시적인 오류로 본문을 못 읽은 글은 하루 동안 보내지 않고, 그 뒤에는 요약으로 보낸다', async () => {
    const { webhook, getTitles } = createStubWebhook()
    const items = [
        createItem('new', { content: null }),
        createItem('late', { content: null, publishedAt: fromNow(-HOURS_PER_DAY - 1) }),
        createItem('undated', { content: null, publishedAt: null }),
    ]
    const provider = createProvider(items, async () => {
        throw new TemporaryFetchError(new Error('응답 503'))
    })
    expect(await collectProvider(provider, webhook)).toMatchObject({ fresh: 3, inserted: 2, deferredCount: 1, missingBodyCount: 2, error: null })
    expect(getTitles()).toEqual(['late', 'undated'])
})
