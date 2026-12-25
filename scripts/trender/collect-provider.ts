import { createBatches, toIngestItem } from '@scripts/trender/batch'
import { resolveHtmlUrls } from '@scripts/trender/html'
import { TemporaryFetchError } from '@scripts/trender/http'
import type { CollectedItem, Provider } from '@scripts/trender/provider.type'
import { type Webhook, WebhookError } from '@scripts/trender/webhook'

const MAX_ITEMS = 15
const MS_PER_MINUTE = 60 * 1000
const MAX_AGE_MS = 14 * 24 * 60 * MS_PER_MINUTE
const MAX_BODY_WAIT_MS = 24 * 60 * MS_PER_MINUTE
const MAX_LEAD_MS = 10 * MS_PER_MINUTE

export type CollectResult = {
    id: string
    found: number
    fresh: number
    inserted: number
    rejectedFields: readonly string[]
    missingBodyCount: number
    deferredCount: number
    bodyLengths: readonly number[]
    error: string | null
    isSetupFailure: boolean
}

const EMPTY_RESULT: Omit<CollectResult, 'id'> = {
    found: 0,
    fresh: 0,
    inserted: 0,
    rejectedFields: [],
    missingBodyCount: 0,
    deferredCount: 0,
    bodyLengths: [],
    error: null,
    isSetupFailure: false,
}

const isRecent = ({ publishedAt }: CollectedItem) => publishedAt === null || Date.parse(publishedAt) >= Date.now() - MAX_AGE_MS

const isAhead = ({ publishedAt }: CollectedItem) => publishedAt !== null && Date.parse(publishedAt) > Date.now() + MAX_LEAD_MS

const listCandidates = (items: readonly CollectedItem[]) => {
    const itemByUrl = new Map<string, CollectedItem>()
    for (const item of items) {
        const url = item.url.trim().toWellFormed()
        if (!itemByUrl.has(url)) itemByUrl.set(url, { ...item, url })
    }
    return [...itemByUrl.values()].filter(isRecent)
}

const pickItems = (items: readonly CollectedItem[]) => [...items.filter((item) => !isAhead(item)), ...items.filter(isAhead)].slice(0, MAX_ITEMS)

const canWaitForBody = ({ publishedAt }: CollectedItem) => publishedAt !== null && Date.parse(publishedAt) > Date.now() - MAX_BODY_WAIT_MS

const readBody = async (provider: Provider, item: CollectedItem) => {
    if (item.content) return { body: item.content, isDeferred: false }
    try {
        return { body: (await provider.fetchBody?.(item)) || null, isDeferred: false }
    } catch (error) {
        return { body: null, isDeferred: error instanceof TemporaryFetchError && canWaitForBody(item) }
    }
}

const resolveUrls = (content: string, url: string) => {
    try {
        return resolveHtmlUrls(content, url)
    } catch {
        return content
    }
}

const readItems = async (provider: Provider, picked: readonly CollectedItem[]) => {
    const items: CollectedItem[] = []
    let missingBodyCount = 0
    let deferredCount = 0

    for (const item of picked) {
        const { body, isDeferred } = await readBody(provider, item)
        if (isDeferred) {
            deferredCount += 1
            continue
        }
        if (body === null) missingBodyCount += 1
        const content = body ?? item.summary
        items.push({ ...item, content: content && resolveUrls(content, item.url) })
    }

    return { items: items.map(toIngestItem), missingBodyCount, deferredCount }
}

const collect = async (provider: Provider, webhook: Webhook | null) => {
    const listed = await provider.list()
    const candidates = listCandidates(listed)
    const missing = webhook && new Set(await webhook.findMissingUrls(candidates.map(({ url }) => url)))
    const fresh = missing ? candidates.filter(({ url }) => missing.has(url)) : candidates
    const { items, missingBodyCount, deferredCount } = await readItems(provider, pickItems(fresh))
    const result = {
        ...EMPTY_RESULT,
        found: listed.length,
        fresh: fresh.length,
        missingBodyCount,
        deferredCount,
        bodyLengths: items.map(({ contentOriginal }) => contentOriginal?.length ?? 0),
    }
    if (!webhook) return result

    let inserted = 0
    const rejectedFields: string[] = []
    for (const batch of createBatches(items)) {
        const answer = await webhook.sendItems(provider.id, batch)
        inserted += answer.inserted
        rejectedFields.push(...answer.rejected.map(({ field }) => field))
    }

    const isAllRejected = items.length > 0 && rejectedFields.length === items.length
    return { ...result, inserted, rejectedFields, error: isAllRejected ? '보낸 글이 모두 거절됐다' : null }
}

/**
 * Reads a source and sends its new articles to the hub. A failure is part of the result, so that the other sources go on.
 * @param webhook - `null` for a dry run, which counts every recent article as new and sends nothing
 */
export const collectProvider = async (provider: Provider, webhook: Webhook | null): Promise<CollectResult> => {
    try {
        return { id: provider.id, ...(await collect(provider, webhook)) }
    } catch (error) {
        return {
            ...EMPTY_RESULT,
            id: provider.id,
            error: error instanceof Error ? error.message : String(error),
            isSetupFailure: error instanceof WebhookError && error.isSetupFailure,
        }
    }
}
