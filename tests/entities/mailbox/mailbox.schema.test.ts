import { describe, expect, test } from 'bun:test'
import {
    mailboxAccountSchema,
    mailboxDraftSchema,
    mailboxFolderSchema,
    mailboxMessageDetailSchema,
    mailboxMessageSchema,
} from '@entities/mailbox/mailbox.schema'
import {
    createMailboxAccount,
    createMailboxAttachment,
    createMailboxDraft,
    createMailboxFolder,
    createMailboxMessage,
    createMailboxMessageDetail,
} from '@tests/support/mail/create-mailbox-data'

const recipient = { name: 'Bob', address: 'bob@example.com' }

describe('메일', () => {
    test('화면이 쓰지 않는 칸은 버리고 나머지는 그대로 둔다', () => {
        const message = createMailboxMessage()
        const detail = createMailboxMessageDetail({ attachments: [createMailboxAttachment()] })

        expect(mailboxMessageSchema.parse({ ...message, remoteMessageId: 'r1', createdAt: '2026-01-15T10:00:00Z' })).toEqual(message)
        expect(mailboxMessageDetailSchema.parse({ ...detail, remoteMessageId: 'r1' })).toEqual(detail)
        expect(mailboxDraftSchema.parse(createMailboxDraft())).toEqual(createMailboxDraft())
    })

    test('null 로 온 받는 사람은 빈 목록이 된다', () => {
        const detail = mailboxMessageDetailSchema.parse({ ...createMailboxMessageDetail(), toAddresses: null, ccAddresses: null, bccAddresses: null })

        expect([detail.toAddresses, detail.ccAddresses, detail.bccAddresses]).toEqual([[], [], []])
    })

    test('모양이 어긋난 주소만 빠지고 나머지 받는 사람은 남는다', () => {
        const toAddresses = [{ name: 'Nobody' }, null, recipient, { address: 'carol@example.com' }]

        expect(mailboxMessageSchema.parse({ ...createMailboxMessage(), toAddresses }).toAddresses).toEqual([
            recipient,
            { name: '', address: 'carol@example.com' },
        ])
    })

    test('글자와 날짜가 어긋나도 메일은 남고, id 나 참거짓이 어긋나면 거절한다', () => {
        const message = createMailboxMessage()

        expect(mailboxMessageSchema.parse({ ...message, subject: 3, fromAddress: 'alice', sentAt: undefined })).toEqual({
            ...message,
            subject: null,
            fromAddress: null,
            sentAt: null,
        })
        expect(mailboxMessageSchema.safeParse({ ...message, id: '1' }).success).toBe(false)
        expect(mailboxMessageSchema.safeParse({ ...message, isRead: 'false' }).success).toBe(false)
    })
})

test('보관함 저장을 모르는 hub 의 응답은 꺼진 것으로, 저장되지 않은 것으로 본다', () => {
    const account = { ...createMailboxAccount(), savesAttachments: undefined }
    const detail = {
        ...createMailboxMessageDetail(),
        attachments: [{ ...createMailboxAttachment(), assetId: undefined, assetFolderId: undefined }],
    }

    expect(mailboxAccountSchema.parse(account).savesAttachments).toBe(false)
    expect(mailboxMessageDetailSchema.parse(detail).attachments).toEqual([createMailboxAttachment()])
})

test('모르는 폴더 종류는 custom, 모르는 메일 회사는 imap 으로 본다', () => {
    expect(mailboxFolderSchema.parse({ ...createMailboxFolder(), type: 'outbox' }).type).toBe('custom')
    expect(mailboxAccountSchema.parse({ ...createMailboxAccount(), provider: 'other', lastSyncStatus: 'running' })).toMatchObject({
        provider: 'imap',
        lastSyncStatus: 'running',
    })
})
