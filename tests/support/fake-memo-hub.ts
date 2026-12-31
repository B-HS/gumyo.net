import { getSchema, type JSONContent } from '@tiptap/core'
import { prosemirrorJSONToYDoc, prosemirrorJSONToYXmlFragment, yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import { IDBFactory } from 'fake-indexeddb'
import * as Y from 'yjs'
import { z } from 'zod'
import type { MemoAccess, ReceivedInvite } from '@entities/memo/access/access.schema'
import { type AiProvider, aiProviderNameSchema, aiProviderSchema } from '@entities/ai/ai.type'
import {
    type Ask,
    type AskFound,
    askFoundSchema,
    type AskMessage,
    askSchema,
    type IndexSettings,
    indexSettingsSchema,
} from '@entities/memo/ask/ask.schema'
import { BODY_FIELD, BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { type MemoValues, memoValuesSchema } from '@entities/memo/database/value.schema'
import type { MemoBlock } from '@entities/memo/body/body.schema'
import { type MemoFile, memoFileSchema } from '@entities/memo/file/file.schema'
import type { MemoHistoryEntry, MemoVersion } from '@entities/memo/history/history.schema'
import type { MemoDevice } from '@entities/memo/device/device.schema'
import type { MemoSchedule } from '@entities/memo/notification/notification.schema'
import { NEW_PUBLICATION } from '@entities/memo/publication/publication'
import { type Publication, publicationSchema } from '@entities/memo/publication/publication.schema'
import { type MemoPage, memoPageSchema } from '@entities/memo/page/page.schema'
import { applyOperations } from '@entities/memo/sync/apply-operations'
import { DEFAULT_MEMO_SETTINGS, type MemoSettings, memoSettingsSchema } from '@entities/memo/settings/settings.schema'
import { listTags } from '@entities/memo/tag/tag-list'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import type { Automation } from '@entities/memo/automation/automation.schema'
import type { MemoThread } from '@entities/memo/comment/comment.schema'
import { type Webhook, type WebhookDelivery, webhookSchema } from '@entities/memo/webhook/webhook.schema'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'
import { createAiProvider } from '@tests/support/create-ai-provider'
import { createMemoFile } from '@tests/support/create-memo-file'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoView } from '@tests/support/create-memo-source'
import { setUpFakeEventSource } from '@tests/support/fake-event-source'
import { createFakeMemoAccess, type FakeReceived } from '@tests/support/fake-memo-access'
import { createFakeMemoAutomations } from '@tests/support/fake-memo-automations'
import { createFakeMemoCalendar, type FakeCalendar, NO_CALENDAR } from '@tests/support/fake-memo-calendar'
import { createFakeMemoComments } from '@tests/support/fake-memo-comments'
import { createFakeMemoDevices } from '@tests/support/fake-memo-devices'
import { createFakeMemoNotifications, type FakeNotification } from '@tests/support/fake-memo-notifications'
import { createFakeMemoVault } from '@tests/support/fake-memo-vault'
import { createFakeMemoStructure } from '@tests/support/fake-memo-structure'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

/** A version with the top blocks that the memo had then. */
export type FakeVersion = MemoVersion & { content: JSONContent[] }

/** A conversation with what was said in it. */
export type FakeAsk = Ask & { messages: AskMessage[] }

/** What the hub finds for every question, and what the model writes piece by piece. */
export type FakeAnswer = AskFound & { pieces: readonly string[]; failure?: string }

type FakeMemoHubOptions = {
    pages: readonly MemoPage[]
    /** The top blocks of the bodies, as the editor writes them. */
    bodies?: Readonly<Record<string, JSONContent[]>>
    blocks?: Readonly<Record<string, readonly MemoBlock[]>>
    schemaVersion?: number
    /** The newest first. */
    history?: Readonly<Record<string, readonly (FakeVersion | Extract<MemoHistoryEntry, { type: 'activity' }>)[]>>
    files?: readonly MemoFile[]
    publications?: readonly Publication[]
    webhooks?: readonly Webhook[]
    /** What opens the maps of Apple. `null` as long as the hub has none, and `refused` for somebody who is no admin. */
    mapsToken?: string | null | 'refused'
    /** What was sent to every webhook, the newest first. */
    deliveries?: readonly WebhookDelivery[]
    /** What people say about pages. */
    threads?: readonly MemoThread[]
    automations?: readonly Automation[]
    /** The AIs that the user has connected. */
    providers?: readonly AiProvider[]
    asks?: readonly FakeAsk[]
    index?: IndexSettings
    sources?: readonly MemoSource[]
    views?: readonly MemoView[]
    /** What the hub works out for the rows. */
    madeValues?: Readonly<Record<string, MemoValues>>
    /** What the user was told, the newest first. */
    notifications?: readonly FakeNotification[]
    schedules?: readonly MemoSchedule[]
    devices?: readonly MemoDevice[]
    /** What others have let the user see, and who may see which page. */
    received?: readonly FakeReceived[]
    access?: Readonly<Record<string, MemoAccess>>
    invites?: readonly ReceivedInvite[]
    links?: Readonly<Record<string, FakeReceived>>
    calendar?: Partial<FakeCalendar>
    settings?: Partial<MemoSettings>
    /** Answers before the rest of the hub does. `null` leaves it to the rest. */
    answer?: (call: { pathname: string; method: string; body: unknown }) => Response | null
}

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const NO_CONTENT = 204
const RELATED_AT_ONCE = 100
const WEBHOOKS_PATH = '/api/memo/webhooks'
const DEVICES_PATH = '/api/memo/devices'
const FILES_PATH = '/api/memo/files'

const ASKS_PATH = '/api/memo/asks'
const PROVIDERS_PATH = '/api/ai/providers'
const NO_INDEX: IndexSettings = { indexer: null, pageCount: 0, indexedPageCount: 0, serverSeenAt: null }
const MODEL_NAMES = ['Sonnet', 'Haiku'] as const
const ASKED_AT = '2026-12-29T10:00:00.000Z'

const newAskSchema = askSchema.pick({ id: true, scope: true, title: true }).partial()
const presenceSchema = z.strictObject({ clientId: z.string(), pageId: z.string(), state: z.string().nullable() })
const questionSchema = z.object({ content: z.string(), provider: z.string(), modelId: z.string() })
const localAnswerSchema = z.object({ question: z.string(), content: z.string(), modelId: z.string(), ...askFoundSchema.shape })
const connectSchema = z.object({ provider: aiProviderNameSchema, credentials: z.object({ apiKey: z.string() }) })
const templateRowSchema = z.object({
    id: z.string(),
    sourceId: z.string().nullable().default(null),
    parentId: z.string().nullable().default(null),
    position: z.string().default('a9'),
    templateId: z.string(),
    title: z.string().default(''),
    values: memoValuesSchema.default({}),
})
const newDatabaseSchema = z.object({ id: z.string(), title: z.string() })
const csvSchema = z.object({ id: z.string(), csv: z.string() })
const importSchema = z.object({
    pages: z.array(
        memoPageSchema
            .pick({ id: true, parentId: true, title: true, kind: true })
            .extend({ markdown: z.string().optional(), createdAt: z.string().optional() }),
    ),
})
const exportSchema = z.object({ ids: z.array(z.string()) })
const newPageSchema = z.object({ id: z.string(), title: z.string(), markdown: z.string() })
const formulaSchema = z.object({ expression: z.string() })
const appendSchema = z.object({ append: z.string() })

const writeEvent = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

const LIST_KEYS = { mutations: 'mutations' } as const

const readText = (body: unknown) => (typeof body === 'object' && body !== null && 'text' in body && typeof body.text === 'string' ? body.text : '')

const readName = (body: unknown) => (typeof body === 'object' && body !== null && 'name' in body && typeof body.name === 'string' ? body.name : null)

const readMutations = (body: unknown): readonly ({ id: string } & MemoOperation)[] => {
    if (typeof body !== 'object' || body === null || !(LIST_KEYS.mutations in body) || !Array.isArray(body.mutations)) return []
    return body.mutations
}

/** Plays the memo API of the hub in a browser that has nothing yet. `setOffline` cuts the connection. Call `mock.restore()` after each test. */
export const setUpFakeMemoHub = ({
    pages: firstPages,
    bodies = {},
    blocks = {},
    schemaVersion = BODY_SCHEMA_VERSION,
    history = {},
    files: firstFiles = [],
    publications: firstPublications = [],
    webhooks: firstWebhooks = [],
    mapsToken = null,
    deliveries: firstDeliveries = [],
    threads = [],
    automations: firstAutomations = [],
    providers: firstProviders = [],
    asks: firstAsks = [],
    index: firstIndex = NO_INDEX,
    sources = [],
    views = [],
    madeValues = {},
    notifications: firstNotifications = [],
    schedules = [],
    devices: firstDevices = [],
    received = [],
    access = {},
    invites = [],
    links = {},
    calendar: firstCalendar = {},
    settings: firstSettings = {},
    answer: answerFirst,
}: FakeMemoHubOptions) => {
    const sharing = createFakeMemoAccess({ received, access, invites, links })
    const talk = createFakeMemoComments(threads, { id: 'user-1', name: '김하늘', image: null })
    globalThis.indexedDB = new IDBFactory()
    Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: {
            request: async (_name: string, first: object | ((lock: object) => unknown), task?: (lock: object) => unknown) =>
                typeof first === 'function' ? first({}) : task?.({}),
        },
    })

    const documents = new Map(
        Object.entries(bodies).map(([pageId, content]) => [pageId, prosemirrorJSONToYDoc(schema, { type: 'doc', content }, BODY_FIELD)]),
    )
    const hub: { pages: ReadonlyMap<string, MemoPage>; seq: number; isOffline: boolean; refusal: string | null } = {
        pages: new Map(
            firstPages.map((page) => [page.id, documents.has(page.id) ? { ...page, documentRevision: page.documentRevision ?? 1 } : page]),
        ),
        seq: Math.max(1, ...firstPages.map(({ seq }) => seq)),
        isOffline: false,
        refusal: null,
    }
    const live = setUpFakeEventSource()
    const presences: z.infer<typeof presenceSchema>[] = []
    const structure = createFakeMemoStructure({
        sources,
        views,
        listValues: (propertyId) => [...hub.pages.values()].flatMap(({ values }) => values[propertyId] ?? []),
    })
    const sent: ({ id: string } & MemoOperation)[] = []
    const made = new Map(Object.entries(madeValues))
    const checkedFormulas: string[] = []
    const csvPieces: { id: string; csv: string }[] = []

    const checkFormula = (body: unknown) => {
        const { expression } = formulaSchema.parse(body)
        checkedFormulas.push(expression)
        const place = expression.indexOf('nothing')
        if (place >= 0) return createDataResponse({ error: { message: 'nothing 은 없는 함수입니다', position: place }, result: null, value: null })
        return createDataResponse({ error: null, result: { type: 'number' }, expression, value: { number: 42 } })
    }

    const queryRows = (sourceId: string) => {
        const rows = [...hub.pages.values()].filter((page) => page.sourceId === sourceId)
        return createDataResponse({ items: rows.map(({ id }) => ({ id, values: made.get(id) ?? {} })), nextCursor: null })
    }

    const carryOut = (mutation: { id: string } & MemoOperation) => {
        const { id, ...operation } = mutation
        if (sharing.takeCreated(operation)) {
            sent.push(mutation)
            return { id, status: 'applied' }
        }
        const changed = applyOperations(hub.pages, [{ id, order: 0, changedAt: new Date().toISOString(), operation }], structure.sources)
        structure.carryOut(id, operation)
        if (operation.type === 'page.create' && operation.page.kind === 'database') structure.addDatabase(operation.page.id)
        hub.seq += 1
        hub.pages = new Map([...changed].map(([pageId, page]) => [pageId, page === hub.pages.get(pageId) ? page : { ...page, seq: hub.seq }]))
        sent.push(mutation)
        return { id, status: 'applied' }
    }

    const files = new Map(firstFiles.map((file) => [file.id, file]))
    const fileState: { refusal: string | null } = { refusal: null }

    const answerFile = (path: string, method: string, body: unknown, kind: string | null) => {
        const [id = '', part] = path.split('/').slice(1)
        if (id === '')
            return createDataResponse({ items: [...files.values()].filter((file) => kind === null || file.kind === kind), nextCursor: null })
        if (id === 'prepare') {
            if (fileState.refusal !== null) return createErrorResponse(413, fileState.refusal, path)
            const sent = memoFileSchema.partial().required({ id: true }).parse(body)
            const file = createMemoFile(sent)
            files.set(file.id, file)
            return createDataResponse({ file, upload: null })
        }
        const file = files.get(id)
        if (file === undefined) return createErrorResponse(404, 'MEMO_FILE_NOT_FOUND', id)
        if (part === 'content') return new Response(`content of ${file.name}`, { headers: { 'Content-Type': file.mimeType ?? '' } })
        if (method === 'DELETE') {
            files.delete(id)
            return createDataResponse({ id })
        }
        const changed = method === 'PATCH' ? { ...file, name: readName(body) ?? file.name } : file
        files.set(id, changed)
        return createDataResponse({ ...changed, url: file.status === 'ready' ? `${FILES_PATH}/${id}/content` : null })
    }

    const publications = new Map(firstPublications.map((publication) => [publication.pageId, publication]))

    const answerPublication = (pageId: string, method: string, body: unknown) => {
        const page = hub.pages.get(pageId)
        if (page === undefined) return createErrorResponse(404, 'MEMO_PAGE_NOT_FOUND', pageId)
        hub.seq += 1
        hub.pages = new Map([...hub.pages, [pageId, { ...page, isPublished: method === 'PUT', seq: hub.seq }]])
        if (method === 'DELETE') {
            publications.delete(pageId)
            return new Response(null, { status: NO_CONTENT })
        }
        const former = publications.get(pageId)
        const { slug = former?.slug ?? `auto-${pageId}`, ...sent } = publicationSchema.partial().parse(body)
        if ([...publications.values()].some((other) => other.slug === slug && other.pageId !== pageId))
            return createErrorResponse(409, 'MEMO_SLUG_TAKEN', slug)
        const saved = { ...NEW_PUBLICATION, ...sent, slug, pageId, createdAt: former?.createdAt ?? '2026-12-29T08:31:00.000Z' }
        publications.set(pageId, saved)
        return createDataResponse(saved)
    }

    const webhooks = new Map(firstWebhooks.map((webhook) => [webhook.id, webhook]))
    const deliveries = [...firstDeliveries]
    /** What the address of every webhook answers. */
    const receiver = { status: 200 }

    const deliver = (delivery: WebhookDelivery) => {
        const { status: responseStatus } = receiver
        return {
            ...delivery,
            status: responseStatus < 300 ? ('delivered' as const) : ('failed' as const),
            attempts: 1,
            responseStatus,
            durationMs: 84,
        }
    }

    const answerWebhook = (path: string, method: string, body: unknown, wanted: string | null) => {
        const [id = '', part] = path.split('/').slice(1)
        if (id === '' && method === 'GET') return createDataResponse([...webhooks.values()])
        const sent = webhookSchema.partial().parse(body ?? {})
        if (id === '') {
            const webhook: Webhook = {
                id: `webhook-${webhooks.size + 1}`,
                name: '',
                url: '',
                events: [],
                pageId: null,
                isActive: true,
                failingSince: null,
                createdAt: '2026-12-29T09:00:00.000Z',
                ...sent,
            }
            webhooks.set(webhook.id, webhook)
            return createDataResponse({ ...webhook, secret: 'whsec_first' })
        }
        const webhook = webhooks.get(id)
        if (webhook === undefined) return createErrorResponse(404, 'MEMO_WEBHOOK_NOT_FOUND', id)
        if (part === 'secret') return createDataResponse({ ...webhook, secret: 'whsec_second' })
        if (part === 'deliveries')
            return createDataResponse({ items: deliveries.filter(({ status }) => wanted === null || status === wanted), nextCursor: null })
        if (part === 'test') {
            const createdAt = new Date().toISOString()
            const delivery = deliver({
                id: `delivery-${deliveries.length + 1}`,
                event: 'ping',
                payload: { event: 'ping', occurredAt: createdAt },
                status: 'waiting',
                attempts: 0,
                nextAt: null,
                responseStatus: null,
                failure: null,
                durationMs: null,
                createdAt,
            })
            deliveries.unshift(delivery)
            return createDataResponse(delivery)
        }
        if (method === 'DELETE') {
            webhooks.delete(id)
            return new Response(null, { status: NO_CONTENT })
        }
        const changed = { ...webhook, ...sent }
        webhooks.set(id, changed)
        return createDataResponse(changed)
    }

    const providers = new Map(firstProviders.map((provider) => [provider.id, provider]))
    const asks = new Map(firstAsks.map((ask) => [ask.id, ask]))
    const index = { value: firstIndex }
    const answer: { value: FakeAnswer; gate: Promise<unknown> } = {
        value: { usedVectors: false, sources: [], pieces: [] },
        gate: Promise.resolve(),
    }
    const questions: unknown[] = []

    const answerProviders = (path: string, method: string, body: unknown) => {
        const id = Number(path.slice(1))
        if (path === '' && method === 'GET') return createDataResponse([...providers.values()])
        if (path === '') {
            const { provider, credentials } = connectSchema.parse(body)
            if (credentials.apiKey === 'wrong') return createErrorResponse(401, 'AI_CREDENTIALS_INVALID', 'invalid x-api-key')
            const connected = createAiProvider(provider, { id: providers.size + 1 })
            providers.set(connected.id, connected)
            return createDataResponse(connected)
        }
        const provider = providers.get(id)
        if (provider === undefined) return createErrorResponse(404, 'AI_PROVIDER_NOT_FOUND', path)
        if (method === 'DELETE') {
            providers.delete(id)
            return createDataResponse({ deleted: true })
        }
        const changed = { ...provider, ...aiProviderSchema.partial().parse(body) }
        providers.set(id, changed)
        return createDataResponse(changed)
    }

    const keepAnswer = (ask: FakeAsk, question: string, message: Omit<AskMessage, 'id' | 'role' | 'createdAt'>) => {
        const count = ask.messages.length
        const asked = { sources: [], provider: null, modelId: null, createdAt: ASKED_AT }
        const kept: AskMessage = { ...message, id: `message-${count + 2}`, role: 'assistant', createdAt: ASKED_AT }
        ask.messages.push({ ...asked, id: `message-${count + 1}`, role: 'user', content: question }, kept)
        asks.set(ask.id, { ...ask, title: ask.title ?? question, updatedAt: ASKED_AT })
        return kept
    }

    const streamAnswer = (ask: FakeAsk, body: unknown) => {
        const { content, provider, modelId } = questionSchema.parse(body)
        const { pieces, failure, ...found } = answer.value
        const { gate } = answer
        const encoder = new TextEncoder()
        const stream = new ReadableStream<Uint8Array>({
            start: async (controller) => {
                const send = (event: string, data: unknown) => controller.enqueue(encoder.encode(writeEvent(event, data)))
                send('sources', found)
                pieces.forEach((text) => send('delta', { text }))
                await gate
                if (failure === undefined) send('done', keepAnswer(ask, content, { content: pieces.join(''), ...found, provider, modelId }))
                else send('error', { code: failure, message: failure })
                controller.close()
            },
        })
        return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } })
    }

    const answerAsk = (path: string, method: string, body: unknown) => {
        const [id = '', part] = path.split('/').slice(1)
        if (id === '' && method === 'GET')
            return createDataResponse({ items: [...asks.values()].map((ask) => askSchema.parse(ask)), nextCursor: null })
        if (id === '') {
            const sent = newAskSchema.parse(body)
            const ask: FakeAsk = { title: null, scope: null, createdAt: ASKED_AT, updatedAt: ASKED_AT, messages: [], ...sent, id: sent.id ?? 'ask' }
            asks.set(ask.id, ask)
            return createDataResponse(ask)
        }
        const ask = asks.get(id)
        if (ask === undefined) return createErrorResponse(404, 'MEMO_ASK_NOT_FOUND', id)
        if (part === 'messages' && method === 'GET') return createDataResponse(ask.messages)
        if (part === 'messages') {
            questions.push(body)
            return streamAnswer(ask, body)
        }
        if (part === 'prompt') {
            const { usedVectors, coverage, sources } = answer.value
            return createDataResponse({
                system: '메모로만 답한다',
                messages: [{ role: 'user', content: '조각과 질문' }],
                usedVectors,
                coverage,
                sources,
            })
        }
        if (part === 'answers') {
            const { question, ...message } = localAnswerSchema.parse(body)
            return createDataResponse(keepAnswer(ask, question, { ...message, provider: null }))
        }
        if (method === 'DELETE') {
            asks.delete(id)
            return new Response(null, { status: NO_CONTENT })
        }
        const changed = { ...ask, ...newAskSchema.parse(body) }
        asks.set(id, changed)
        return createDataResponse(changed)
    }

    /** What was written as Markdown: whole memos and what went below the text of others. */
    const writtenMarkdowns: { pageId: string; title?: string; markdown: string }[] = []

    /** The titles of the rows that a relation leads to, by the page and the property. */
    const related = new Map<string, readonly string[]>()

    const answerRelated = (pageId: string, propertyId: string, cursor: string | null) => {
        const titles = related.get(`${pageId}/${propertyId}`) ?? []
        const start = Number(cursor ?? 0)
        const end = start + RELATED_AT_ONCE
        return createDataResponse({
            count: titles.length,
            items: titles.slice(start, end).map((title, index) => ({ id: `related-${start + index}`, title, icon: null })),
            nextCursor: end < titles.length ? `${end}` : null,
        })
    }

    /** A row with what a template has. */
    const createFromTemplate = ({ templateId, values, ...row }: z.output<typeof templateRowSchema>) => {
        const template = hub.pages.get(templateId)
        if (template === undefined) return createErrorResponse(404, 'MEMO_PAGE_NOT_FOUND', templateId)
        hub.seq += 1
        hub.pages = new Map([
            ...hub.pages,
            [row.id, createMemoPage({ ...row, title: row.title || template.title, values: { ...template.values, ...values }, seq: hub.seq })],
        ])
        return createDataResponse(hub.pages.get(row.id))
    }

    /** Reads the first column as titles, and has one cell that it cannot read. */
    const answerCsv = (sourceId: string, method: string, body: unknown) => {
        if (method === 'GET') return new Response('\ufeff이름\r\n', { headers: { 'content-type': 'text/csv' } })
        const piece = csvSchema.parse(body)
        csvPieces.push(piece)
        const source = structure.sources.get(sourceId)
        const lines = piece.csv.split('\n').slice(1)
        hub.seq += 1
        const rows = lines.map((line, index) =>
            createMemoPage({ id: `${piece.id}-${index}`, title: line.split(',')[0], sourceId, parentId: source?.databaseId, seq: hub.seq }),
        )
        hub.pages = new Map([...hub.pages, ...rows.map((row) => [row.id, row] as const)])
        return createDataResponse({ source, rowCount: rows.length, lostCount: 1 })
    }

    /** What came from files. The next pile waits for `gate`, and nothing with the title `refusedTitle` gets in. */
    const transfer: { pages: z.output<typeof importSchema>['pages']; refusedTitle: string | null; gate: Promise<unknown> } = {
        pages: [],
        refusedTitle: null,
        gate: Promise.resolve(),
    }

    const importPages = async (body: unknown) => {
        const { pages } = importSchema.parse(body)
        await transfer.gate
        const added = pages.filter(({ title }) => title !== transfer.refusedTitle)
        transfer.pages.push(...added)
        added.filter(({ kind }) => kind === 'database').forEach(({ id }) => structure.addDatabase(id))
        hub.seq += 1
        const created = added.map(({ markdown, ...page }) => createMemoPage({ ...page, snippet: markdown ?? null, seq: hub.seq }))
        hub.pages = new Map([...hub.pages, ...created.map((page) => [page.id, page] as const)])
        live.tell('changed', { seq: hub.seq })
        const results = pages.map(({ id, title }) => ({ id, status: title === transfer.refusedTitle ? 'rejected' : 'created' }))
        return createDataResponse({ seq: hub.seq, results })
    }

    const exportPages = (body: unknown) => {
        const items = exportSchema.parse(body).ids.flatMap((id) => {
            const page = hub.pages.get(id)
            const markdown = page?.encryption === null ? `${getDocument(id).getXmlFragment(BODY_FIELD).toDOM().textContent ?? ''}\n` : null
            return page === undefined ? [] : [{ page, markdown, fileIds: [], values: null }]
        })
        return createDataResponse({ items, remainingIds: [], missingIds: [] })
    }

    const createFromMarkdown = (body: unknown) => {
        const { id, title, markdown } = newPageSchema.parse(body)
        hub.seq += 1
        hub.pages = new Map([...hub.pages, [id, createMemoPage({ id, title, seq: hub.seq })]])
        writtenMarkdowns.push({ pageId: id, title, markdown })
        return createDataResponse(hub.pages.get(id))
    }

    const redeliver = (id: string | undefined) => {
        const index = deliveries.findIndex((delivery) => delivery.id === id)
        const former = deliveries[index]
        if (former === undefined) return createErrorResponse(404, 'MEMO_WEBHOOK_NOT_FOUND', `${id}`)
        const delivery = deliver(former)
        deliveries[index] = delivery
        return createDataResponse(delivery)
    }

    const versions: string[] = []
    const pageStates: { pageId: string; body: unknown }[] = []
    const histories = new Map(Object.entries(history))
    const markdowns: string[] = []
    const searches: unknown[] = []
    const quickNotes: unknown[] = []
    const devices = createFakeMemoDevices(firstDevices)
    const notifications = createFakeMemoNotifications({ notifications: firstNotifications, schedules })
    const automations = createFakeMemoAutomations(firstAutomations, (sourceId) => structure.sources.get(sourceId)?.databaseId)
    /** What was put into a text without an editor. */
    const insertions: { pageId: string; body: unknown }[] = []
    const vault = createFakeMemoVault()
    const settingsChanges: unknown[] = []
    const settings: { value: MemoSettings } = { value: { ...DEFAULT_MEMO_SETTINGS, ...firstSettings } }
    const tagChanges: unknown[] = []
    const deletedIds: string[] = []

    const getDocument = (pageId: string) => {
        const document = documents.get(pageId) ?? new Y.Doc()
        documents.set(pageId, document)
        return document
    }

    const answerLocked = (pageId: string, part: string, method: string, body: unknown, headers: Headers) =>
        vault.answerPage({ pageId, part, method, body, headers }, ({ revision, update }) => {
            const page = hub.pages.get(pageId)
            if (page === undefined) throw new Error('no page')
            documents.delete(pageId)
            if (update !== null) Y.applyUpdate(getDocument(pageId), update)
            hub.seq += 1
            const encryption = vault.texts.get(pageId)?.encryption ?? null
            hub.pages = new Map([...hub.pages, [pageId, { ...page, encryption, snippet: '', documentRevision: revision, seq: hub.seq }]])
            return { seq: hub.seq }
        })

    const addUpdate = (pageId: string, body: unknown) => {
        const page = hub.pages.get(pageId)
        if (page === undefined) return createErrorResponse(404, 'MEMO_PAGE_NOT_FOUND', pageId)
        if (hub.refusal !== null) return createErrorResponse(409, hub.refusal, pageId)
        if (typeof body !== 'object' || body === null || !('update' in body) || typeof body.update !== 'string') throw new Error('no update')
        Y.applyUpdate(getDocument(pageId), fromBase64(body.update))
        const revision = (page.documentRevision ?? 0) + 1
        hub.seq += 1
        hub.pages = new Map([...hub.pages, [pageId, { ...page, documentRevision: revision, seq: hub.seq, updatedAt: new Date().toISOString() }]])
        return createDataResponse({ revision, seq: hub.seq })
    }

    const readContent = (pageId: string): JSONContent[] =>
        yXmlFragmentToProseMirrorRootNode(getDocument(pageId).getXmlFragment(BODY_FIELD), schema).toJSON().content ?? []

    const addVersion = (pageId: string, reason: MemoVersion['reason'], name: string | null) => {
        const entries = histories.get(pageId) ?? []
        const { title = '', documentRevision } = hub.pages.get(pageId) ?? {}
        const version: FakeVersion = {
            id: `version-${entries.length + 1}`,
            reason,
            name,
            title,
            revision: documentRevision ?? 0,
            userName: '김하늘',
            createdAt: new Date().toISOString(),
            content: readContent(pageId),
        }
        histories.set(pageId, [version, ...entries])
        return version
    }

    const answerVersion = (pageId: string, path: string, method: string, body: unknown) => {
        const [id, action] = path.split('/')
        const entries = histories.get(pageId) ?? []
        const version = entries.find((entry): entry is FakeVersion => 'content' in entry && entry.id === id)
        if (version === undefined) return createErrorResponse(404, 'MEMO_VERSION_NOT_FOUND', path)
        if (method === 'DELETE') {
            histories.set(
                pageId,
                entries.filter((entry) => entry !== version),
            )
            return createDataResponse({ id })
        }
        if (method === 'PATCH') {
            const renamed = { ...version, name: readName(body) }
            histories.set(
                pageId,
                entries.map((entry) => (entry === version ? renamed : entry)),
            )
            return createDataResponse(renamed)
        }
        if (action === 'restore') {
            addVersion(pageId, 'restore', null)
            const document = getDocument(pageId)
            const before = Y.encodeStateVector(document)
            prosemirrorJSONToYXmlFragment(schema, { type: 'doc', content: version.content }, document.getXmlFragment(BODY_FIELD))
            return addUpdate(pageId, { update: toBase64(Y.encodeStateAsUpdate(document, before)) })
        }
        const document = prosemirrorJSONToYDoc(schema, { type: 'doc', content: version.content }, BODY_FIELD)
        return createDataResponse({ ...version, schemaVersion, update: toBase64(Y.encodeStateAsUpdate(document)) })
    }

    const deletePages = (shouldDelete: (page: MemoPage) => boolean) => {
        const ids = [...hub.pages.values()].filter((page) => page.trashedAt !== null && shouldDelete(page)).map(({ id }) => id)
        hub.pages = new Map([...hub.pages].filter(([id]) => !ids.includes(id)))
        ids.forEach((id) => deletedIds.push(id))
        hub.seq += 1
        return createDataResponse({ pageCount: ids.length })
    }

    const convertBlock = (pageId: string, blockId: string, { id, title }: { id: string; title: string }) => {
        const document = getDocument(pageId)
        const body = document.getXmlFragment(BODY_FIELD)
        const index = body.toArray().findIndex((part) => part instanceof Y.XmlElement && part.getAttribute('id') === blockId)
        if (index < 0) return createErrorResponse(404, 'MEMO_BLOCK_NOT_FOUND', blockId)
        const before = Y.encodeStateVector(document)
        const link = new Y.XmlElement('childPage')
        link.setAttribute('id', `${blockId}-view`)
        link.setAttribute('pageId', id)
        body.delete(index)
        body.insert(index, [link])
        addUpdate(pageId, { update: toBase64(Y.encodeStateAsUpdate(document, before)) })
        structure.addDatabase(id)
        structure.addView(createMemoView({ id: `${blockId}-table`, pageId, blockId: `${blockId}-view`, sourceId: `${id}-source` }))
        hub.seq += 1
        const page = createMemoPage({ id, title, kind: 'database', parentId: pageId, seq: hub.seq })
        hub.pages = new Map([...hub.pages, [id, page]])
        return createDataResponse({ page, revision: hub.pages.get(pageId)?.documentRevision, seq: hub.seq, blockIds: [link.getAttribute('id')] })
    }

    const convertFolder = (folderId: string) => {
        structure.addDatabase(folderId)
        hub.seq += 1
        const convert = (page: MemoPage): MemoPage => {
            if (page.id === folderId) return { ...page, kind: 'database', seq: hub.seq }
            return page.parentId === folderId ? { ...page, sourceId: `${folderId}-source`, seq: hub.seq } : page
        }
        hub.pages = new Map([...hub.pages].map(([id, page]) => [id, convert(page)]))
        return createDataResponse(hub.pages.get(folderId))
    }

    const calendar = createFakeMemoCalendar({
        calendar: { ...NO_CALENDAR, ...firstCalendar },
        getPageTitle: (pageId) => hub.pages.get(pageId)?.title ?? '',
        createPage: (page) => {
            hub.seq += 1
            hub.pages = new Map([...hub.pages, [page.id, createMemoPage({ ...page, seq: hub.seq })]])
        },
    })

    const calls = stubHub(({ path, body, method, headers }) => {
        if (hub.isOffline) throw new TypeError('Failed to fetch')

        const { pathname, searchParams } = new URL(path, window.location.origin)
        const listed = [...hub.pages.values()]
        const given = answerFirst?.({ pathname, method, body }) ?? null
        if (given !== null) return given
        const planned = calendar.answer(pathname, method, body, searchParams)
        if (planned !== null) return planned
        if (pathname === '/api/memo/bootstrap')
            return createDataResponse({ folders: listed.filter(({ kind }) => kind === 'folder'), recentPages: listed.slice(0, 1) })
        if (pathname === '/api/memo/changes') {
            const cursor = Number(searchParams.get('cursor') ?? 0)
            const changed = listed.filter(({ seq }) => seq > cursor)
            return createDataResponse({
                pages: changed,
                values: Object.fromEntries(changed.map(({ id, values }) => [id, values])),
                ...structure.listChanges(),
                ...sharing.listChanges(cursor === 0),
                deleted: [...deletedIds.map((id) => ({ entity: 'page', id })), ...structure.listDeleted()],
                settings: cursor === 0 ? settings.value : null,
                nextCursor: `${hub.seq}`,
                hasMore: false,
            })
        }
        if (pathname === '/api/memo/mutations') return createDataResponse({ seq: hub.seq, results: readMutations(body).map(carryOut) })

        if (pathname === '/api/memo/pages/query') {
            searches.push(body)
            const items = [...hub.pages.values()].flatMap((page) => {
                const text = getDocument(page.id).getXmlFragment(BODY_FIELD).toDOM().textContent ?? ''
                return page.kind === 'page' && text.includes(readText(body)) ? [{ ...page, excerpt: text }] : []
            })
            return createDataResponse({ items, nextCursor: null })
        }
        if (pathname.startsWith('/api/memo/invites')) return sharing.answerInvites(pathname.slice('/api/memo/invites'.length), method, body)
        if (pathname === '/api/memo/presence') {
            presences.push(presenceSchema.parse(body))
            return createDataResponse({ heardBy: 0 })
        }
        if (pathname.startsWith('/api/memo/threads/')) return talk.answerThread(pathname.slice('/api/memo/threads/'.length), method, body)
        if (pathname.startsWith('/api/memo/automations')) return automations.answer(pathname.slice('/api/memo/automations'.length), method, body)
        if (pathname.startsWith('/api/memo/comments/')) return talk.answerComment(pathname.slice('/api/memo/comments/'.length), method, body)
        if (pathname.startsWith('/api/memo/access-requests/')) return sharing.answerRequest(pathname.split('/').at(-1) ?? '', body)
        if (pathname === '/api/memo/pages/import') return importPages(body)
        if (pathname === '/api/memo/pages/export') return exportPages(body)
        if (pathname === '/api/memo/trash') return deletePages(() => true)
        if (pathname === '/api/memo/settings') {
            settingsChanges.push(body)
            settings.value = memoSettingsSchema.parse(Object.assign({}, settings.value, body))
            if (settings.value.showsCalendar !== null) calendar.choose(settings.value.showsCalendar)
            return createDataResponse(settings.value)
        }
        if (pathname === '/api/memo/tags') return createDataResponse(listTags(hub.pages).map(({ name }) => ({ id: `id-${name}`, name })))
        if (pathname.startsWith('/api/memo/tags/')) {
            tagChanges.push(body)
            return createDataResponse(
                pathname.endsWith('/delete') ? { pageCount: 2, smartFolders: [] } : { id: pathname.split('/').at(-1), name: 'new' },
            )
        }

        const queriedId = /^\/api\/memo\/sources\/([^/]+)\/query$/.exec(pathname)?.[1]
        if (queriedId !== undefined) return queryRows(queriedId)
        if (pathname === '/api/memo/maps/token')
            return mapsToken === 'refused' ? createErrorResponse(403, 'MEMO_NOT_ALLOWED', 'maps') : createDataResponse({ token: mapsToken })
        if (pathname === '/api/memo/formulas/check') return checkFormula(body)
        const csvId = /^\/api\/memo\/sources\/([^/]+)\/csv$/.exec(pathname)?.[1]
        if (csvId !== undefined) return answerCsv(csvId, method, body)
        if (pathname.startsWith(DEVICES_PATH)) return devices.answer(pathname.slice(DEVICES_PATH.length + 1), method, body)
        const locked = vault.answer(pathname, method, body)
        if (locked !== null) return locked
        const told = notifications.answer(pathname, searchParams, method, body)
        if (told !== null) return told
        const structured = structure.answer(pathname, method, body)
        if (structured !== null) return structured
        if (pathname.startsWith(FILES_PATH)) return answerFile(pathname.slice(FILES_PATH.length), method, body, searchParams.get('kind'))
        if (pathname === '/api/memo/link-preview')
            return createDataResponse({ url: searchParams.get('url'), title: '한국의 산', description: '이름과 높이' })

        if (pathname.startsWith(WEBHOOKS_PATH)) return answerWebhook(pathname.slice(WEBHOOKS_PATH.length), method, body, searchParams.get('status'))
        if (pathname.startsWith('/api/memo/webhook-deliveries/')) return redeliver(pathname.split('/').at(-2))
        if (pathname.startsWith(ASKS_PATH)) return answerAsk(pathname.slice(ASKS_PATH.length), method, body)
        if (pathname.startsWith(PROVIDERS_PATH)) return answerProviders(pathname.slice(PROVIDERS_PATH.length), method, body)
        const modelsOf = /^\/api\/ai\/([a-z]+)\/models$/.exec(pathname)?.[1]
        if (modelsOf !== undefined)
            return createDataResponse(MODEL_NAMES.map((name) => ({ modelId: `${modelsOf}-${name.toLowerCase()}`, displayName: name })))
        if (pathname === '/api/memo/rag/settings') {
            if (method === 'PUT') index.value = { ...index.value, ...indexSettingsSchema.partial().parse(body) }
            return createDataResponse(index.value)
        }
        if (pathname === '/api/memo/pages' && method === 'POST') {
            const row = templateRowSchema.safeParse(body)
            return row.success ? createFromTemplate(row.data) : createFromMarkdown(body)
        }
        if (pathname === '/api/memo/publications') return createDataResponse([...publications.values()])

        if (pathname === '/api/memo/quick-notes') {
            const page = createMemoPage({ id: 'quick', title: readText(body), seq: hub.seq + 1 })
            hub.seq += 1
            hub.pages = new Map([...hub.pages, [page.id, page]])
            quickNotes.push(body)
            return createDataResponse({ page, isNew: true })
        }

        const [, pageId = '', part] = /^\/api\/memo\/pages\/([^/]+)(?:\/(.+))?$/.exec(pathname) ?? []
        if (part === undefined && pageId !== '' && method === 'DELETE') return deletePages(({ trashRootId }) => trashRootId === pageId)
        if (part === undefined && hub.pages.has(pageId)) return createDataResponse({ ...hub.pages.get(pageId), values: made.get(pageId) ?? {} })
        const [, blockId] = /^blocks\/([^/]+)\/convert$/.exec(part ?? '') ?? []
        const [, relationId] = /^values\/([^/]+)$/.exec(part ?? '') ?? []
        if (relationId !== undefined) return answerRelated(pageId, relationId, searchParams.get('cursor'))
        if (blockId !== undefined) return convertBlock(pageId, blockId, newDatabaseSchema.parse(body))
        if (part === 'threads') return talk.answerPage(pageId, method, body, searchParams.get('state'))
        const shared = part === undefined ? null : sharing.answerPage(pageId, part, method, body)
        if (shared !== null) return shared
        if (part?.startsWith('versions/')) return answerVersion(pageId, part.slice('versions/'.length), method, body)
        switch (part) {
            case 'convert':
                return convertFolder(pageId)
            case 'state':
                pageStates.push({ pageId, body })
                return createDataResponse(hub.pages.get(pageId))
            case 'publication':
                return answerPublication(pageId, method, body)
            case 'views':
                return createDataResponse({ total: 128, days: [] })
            case 'automations':
                return automations.answerPage(pageId)
            case 'blocks':
                if (method !== 'POST') return createDataResponse(blocks[pageId] ?? [])
                insertions.push({ pageId, body })
                return createDataResponse({ revision: 1, seq: hub.seq, blockIds: [] })
            case 'lock':
            case 'unlock':
                return answerLocked(pageId, part, method, body, headers)
            case 'document':
                if (vault.texts.has(pageId)) return answerLocked(pageId, part, method, body, headers)
                return createDataResponse({
                    revision: hub.pages.get(pageId)?.documentRevision ?? 0,
                    schemaVersion,
                    update: toBase64(Y.encodeStateAsUpdate(getDocument(pageId))),
                    stateVector: toBase64(Y.encodeStateVector(getDocument(pageId))),
                })
            case 'document/updates':
                return addUpdate(pageId, body)
            case 'markdown':
                if (method === 'PATCH') {
                    writtenMarkdowns.push({ pageId, markdown: appendSchema.parse(body).append })
                    return createDataResponse({ revision: 1 })
                }
                markdowns.push(pageId)
                return createDataResponse({ markdown: '본문\n' })
            case 'history':
                return createDataResponse({
                    items: (histories.get(pageId) ?? []).map((entry) => ('content' in entry ? { ...entry, type: 'version' } : entry)),
                    nextCursor: null,
                })
            case 'versions':
                if (readName(body) !== null) return createDataResponse(addVersion(pageId, 'manual', readName(body)))
                versions.push(pageId)
                return createDataResponse({ id: `${versions.length}` })
            default:
                return createErrorResponse(404, 'NOT_FOUND', pathname)
        }
    })

    /** What another device writes: the hub has it and tells the tabs that are open. */
    const writeElsewhere = (pageId: string, change: (body: Y.XmlFragment) => void) => {
        const document = getDocument(pageId)
        const before = Y.encodeStateVector(document)
        change(document.getXmlFragment(BODY_FIELD))
        const update = toBase64(Y.encodeStateAsUpdate(document, before))
        addUpdate(pageId, { update })
        live.tell('document', { pageId, revision: hub.pages.get(pageId)?.documentRevision, update })
        live.tell('changed', { seq: hub.seq })
    }

    return {
        calls,
        calendar,
        sharing,
        talk,
        automations,
        insertions,
        structure,
        vault,
        transfer,
        notifications,
        devices,
        made,
        related,
        checkedFormulas,
        csvPieces,
        live,
        presences,
        getText: (pageId: string) => getDocument(pageId).getXmlFragment(BODY_FIELD),
        writeElsewhere,
        sent,
        versions,
        pageStates,
        searches,
        quickNotes,
        settingsChanges,
        tagChanges,
        deletedIds,
        markdowns,
        files,
        publications,
        webhooks,
        asks,
        providers,
        questions,
        writtenMarkdowns,
        getIndex: () => index.value,
        /** Every question gets this answer from now on. The end of it waits for `gate`. */
        setAnswer: (value: FakeAnswer, gate: Promise<unknown> = Promise.resolve()) => {
            answer.value = value
            answer.gate = gate
        },
        /** The addresses of the webhooks answer with this status from now on. */
        setReceiver: (status: number) => {
            receiver.status = status
        },
        getHistory: (pageId: string) => histories.get(pageId) ?? [],
        getPage: (id: string) => hub.pages.get(id),
        listRows: (sourceId: string) => [...hub.pages.values()].filter((page) => page.sourceId === sourceId),
        /** The body as the editor would read it. */
        getBody: (id: string): JSONContent => yXmlFragmentToProseMirrorRootNode(getDocument(id).getXmlFragment(BODY_FIELD), schema).toJSON(),
        /** Refuses every edit with a code, until it gets `null`. */
        setRefusal: (code: string | null) => {
            hub.refusal = code
        },
        /** Takes no file until it gets `null`. */
        setFileRefusal: (code: string | null) => {
            fileState.refusal = code
        },
        setOffline: (isOffline: boolean) => {
            hub.isOffline = isOffline
        },
    }
}
