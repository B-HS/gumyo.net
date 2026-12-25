import type { EmailAddress, MailboxAccount, MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { escapeMarkup } from '@shared/lib/escape-markup'
import { textToHtml } from '@shared/mail/lib/email-html'
import { sanitizeMailHtml } from '@shared/mail/lib/sanitize-mail-html'
import { buildSignatureHtml } from '@widgets/mail/compose-form/signature'

export type ReplyMode = 'reply' | 'reply-all' | 'forward'

type ReplyDefaultsParams = {
    mode: ReplyMode
    message: MailboxMessageDetail
    accounts: MailboxAccount[]
    attribution: string
}

const toAddressKey = ({ address }: EmailAddress) => address.toLowerCase()

const dedupeAddresses = (addresses: EmailAddress[], excludedKeys: string[]) => {
    const seenKeys = new Set(excludedKeys)
    return addresses.filter((address) => {
        const key = toAddressKey(address)
        if (seenKeys.has(key)) return false
        seenKeys.add(key)
        return true
    })
}

const createRecipients = ({ mode, message, accounts }: Pick<ReplyDefaultsParams, 'mode' | 'message' | 'accounts'>) => {
    if (mode === 'forward') return { defaultTo: [], defaultCc: [] }
    const { fromAddress, toAddresses, ccAddresses } = message
    const myKeys = accounts.map(({ email }) => email.toLowerCase())
    const isFromMe = !!fromAddress && myKeys.includes(toAddressKey(fromAddress))
    const senders = fromAddress ? [fromAddress] : []
    const defaultTo = isFromMe ? dedupeAddresses(toAddresses, myKeys) : senders
    if (mode === 'reply') return { defaultTo, defaultCc: [] }
    const ccCandidates = isFromMe ? ccAddresses : [...toAddresses, ...ccAddresses]
    return { defaultTo, defaultCc: dedupeAddresses(ccCandidates, [...myKeys, ...defaultTo.map(toAddressKey)]) }
}

const createQuotedBody = ({ bodyHtml, bodyText }: MailboxMessageDetail) => {
    if (bodyHtml) return sanitizeMailHtml(bodyHtml, { isReplyQuote: true })
    return bodyText ? textToHtml(bodyText) : ''
}

const createQuotedHtml = (message: MailboxMessageDetail, attribution: string) => {
    const quotedBody = createQuotedBody(message)
    if (!quotedBody) return undefined
    const attributionHtml = attribution ? `<p style="color:#6b7280">${escapeMarkup(attribution)}</p>` : ''
    return `<br>${attributionHtml}<blockquote style="margin:0 0 0 0.8ex;border-left:2px solid #ccc;padding-left:1ex">${quotedBody}</blockquote>`
}

/** Fills in the reply form. A forwarded message has no recipients and no quote, because the hub adds the original. */
export const createReplyDefaults = ({ mode, message, accounts, attribution }: ReplyDefaultsParams) => ({
    ...createRecipients({ mode, message, accounts }),
    defaultBody: buildSignatureHtml(accounts.find(({ id }) => id === message.accountId)?.signature) || undefined,
    quotedHtml: mode === 'forward' ? undefined : createQuotedHtml(message, attribution),
})
