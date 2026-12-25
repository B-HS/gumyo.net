import { describe, expect, it } from 'bun:test'
import '@tests/support/mail/dom-purify'
import type { MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { createMailboxAccount, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import type { ReplyMode } from '@widgets/mail/reply-section/create-reply-defaults'

const { createReplyDefaults } = await import('@widgets/mail/reply-section/create-reply-defaults')

const ME = { name: 'Me', address: 'me@example.com' }
const YOU = { name: 'You', address: 'you@example.com' }
const THIRD = { name: 'Third', address: 'third@example.com' }
const ACCOUNTS = [createMailboxAccount({ email: 'ME@example.com' })]

const createDefaults = (mode: ReplyMode, changes: Partial<MailboxMessageDetail>, attribution = '') =>
    createReplyDefaults({ mode, message: createMailboxMessageDetail(changes), accounts: ACCOUNTS, attribution })

describe('createReplyDefaults recipients', () => {
    it('replies to the sender of a message someone else sent', () => {
        const message = { fromAddress: YOU, toAddresses: [ME], ccAddresses: [THIRD] }
        expect(createDefaults('reply', message)).toMatchObject({ defaultTo: [YOU], defaultCc: [] })
        expect(createDefaults('reply-all', message)).toMatchObject({ defaultTo: [YOU], defaultCc: [THIRD] })
    })

    it('replies to the original recipients, not to me, when the message is mine', () => {
        expect(createDefaults('reply', { fromAddress: ME, toAddresses: [YOU] }).defaultTo).toEqual([YOU])
    })

    it('keeps me and the To recipients out of Cc when replying all to my own message', () => {
        const defaults = createDefaults('reply-all', { fromAddress: ME, toAddresses: [YOU, ME], ccAddresses: [THIRD, YOU, ME, THIRD] })
        expect(defaults).toMatchObject({ defaultTo: [YOU], defaultCc: [THIRD] })
    })

    it('leaves the recipients of a forwarded message empty', () => {
        expect(createDefaults('forward', { fromAddress: YOU, ccAddresses: [THIRD] })).toMatchObject({ defaultTo: [], defaultCc: [] })
    })
})

describe('createReplyDefaults quote', () => {
    it('quotes a text-only message with its characters escaped and line breaks kept', () => {
        const { quotedHtml } = createDefaults('reply', { bodyHtml: null, bodyText: 'a<b & c\nnext line' })
        expect(quotedHtml).toContain('<blockquote')
        expect(quotedHtml).toContain('a&lt;b &amp; c<br>next line')
    })

    it('escapes the attribution line', () => {
        expect(createDefaults('reply', {}, '<Kim> wrote:').quotedHtml).toContain('&lt;Kim&gt; wrote:')
    })

    it('does not quote a forwarded message or an empty one', () => {
        expect(createDefaults('forward', {}).quotedHtml).toBeUndefined()
        expect(createDefaults('reply', { bodyHtml: null, bodyText: null }, 'Kim wrote:').quotedHtml).toBeUndefined()
    })
})
