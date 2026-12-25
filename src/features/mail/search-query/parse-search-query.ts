export type ParsedSearchQuery = {
    q: string
    fromAddress?: string
    toAddress?: string
    hasAttachment?: boolean
    isRead?: boolean
    isStarred?: boolean
    after?: string
    before?: string
    allAccounts?: boolean
    includeJunk?: boolean
}

export type SearchOperatorKey =
    'fromAddress' | 'toAddress' | 'hasAttachment' | 'isRead' | 'isStarred' | 'after' | 'before' | 'allAccounts' | 'includeJunk'

const TOKEN_PATTERN = /(\w+):"([^"]*)"|(\w+):(\S+)|"([^"]*)"|(\S+)/g
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const isValidDate = (value: string) => {
    if (!DATE_PATTERN.test(value)) return false
    const parsed = new Date(`${value}T00:00:00.000Z`)
    if (Number.isNaN(parsed.getTime())) return false
    return parsed.toISOString().slice(0, 10) === value
}

const applyOperator = (target: ParsedSearchQuery, key: string, value: string, raw: string, freeText: string[]) => {
    const lowerKey = key.toLowerCase()
    const lowerValue = value.toLowerCase()

    if (lowerKey === 'from' && value) {
        target.fromAddress = value
        return
    }
    if (lowerKey === 'to' && value) {
        target.toAddress = value
        return
    }
    if (lowerKey === 'has' && lowerValue === 'attachment') {
        target.hasAttachment = true
        return
    }
    if (lowerKey === 'is' && lowerValue === 'unread') {
        target.isRead = false
        return
    }
    if (lowerKey === 'is' && lowerValue === 'read') {
        target.isRead = true
        return
    }
    if (lowerKey === 'is' && lowerValue === 'starred') {
        target.isStarred = true
        return
    }
    if (lowerKey === 'after' && isValidDate(value)) {
        target.after = value
        return
    }
    if (lowerKey === 'before' && isValidDate(value)) {
        target.before = value
        return
    }
    if (lowerKey === 'account' && lowerValue === 'all') {
        target.allAccounts = true
        return
    }
    if (lowerKey === 'in' && lowerValue === 'anywhere') {
        target.includeJunk = true
        return
    }
    freeText.push(raw)
}

/** Reads operators such as `from:` and `is:unread` out of a search. Anything it does not know stays in `q`. */
export const parseSearchQuery = (input: string): ParsedSearchQuery => {
    const result: ParsedSearchQuery = { q: '' }
    const freeText: string[] = []

    for (const match of input.matchAll(TOKEN_PATTERN)) {
        const [raw, quotedKey, quotedValue, plainKey, plainValue, phrase, word] = match
        if (quotedKey !== undefined) {
            applyOperator(result, quotedKey, quotedValue, raw, freeText)
        } else if (plainKey !== undefined) {
            applyOperator(result, plainKey, plainValue, raw, freeText)
        } else if (phrase !== undefined) {
            if (phrase) freeText.push(phrase)
        } else if (word !== undefined) {
            freeText.push(word)
        }
    }

    result.q = freeText.join(' ').trim()
    return result
}

const quoteIfNeeded = (value: string) => (/\s/.test(value) ? `"${value}"` : value)

/** Writes a parsed search back as text, with the operators after the free text. */
export const buildSearchQuery = (parsed: ParsedSearchQuery): string => {
    const parts: string[] = []
    if (parsed.q) parts.push(parsed.q)
    if (parsed.fromAddress) parts.push(`from:${quoteIfNeeded(parsed.fromAddress)}`)
    if (parsed.toAddress) parts.push(`to:${quoteIfNeeded(parsed.toAddress)}`)
    if (parsed.hasAttachment) parts.push('has:attachment')
    if (parsed.isRead === true) parts.push('is:read')
    if (parsed.isRead === false) parts.push('is:unread')
    if (parsed.isStarred) parts.push('is:starred')
    if (parsed.after) parts.push(`after:${parsed.after}`)
    if (parsed.before) parts.push(`before:${parsed.before}`)
    if (parsed.allAccounts) parts.push('account:all')
    if (parsed.includeJunk) parts.push('in:anywhere')
    return parts.join(' ')
}

export const removeOperator = (parsed: ParsedSearchQuery, key: SearchOperatorKey): ParsedSearchQuery => {
    const next = { ...parsed }
    delete next[key]
    return next
}
