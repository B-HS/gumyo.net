import { describe, expect, it } from 'bun:test'
import '@tests/support/mail/dom-purify'
import { createMailboxAccount, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'

const { createReplyDefaults } = await import('@widgets/mail/reply-section/create-reply-defaults')

const readDefaultBody = (signature: string | null) =>
    createReplyDefaults({
        mode: 'reply',
        message: createMailboxMessageDetail({ accountId: 3 }),
        accounts: [createMailboxAccount({ id: 1, signature: 'Other' }), createMailboxAccount({ id: 3, signature })],
        attribution: '',
    }).defaultBody

describe('createReplyDefaults signature', () => {
    it('starts the body with the signature of the account that received the message', () => {
        expect(readDefaultBody('Cheers,\nBob')).toContain('-- <br>Cheers,<br>Bob')
    })

    it('passes no default body when the account has no signature', () => {
        expect(readDefaultBody(null)).toBeUndefined()
    })
})
