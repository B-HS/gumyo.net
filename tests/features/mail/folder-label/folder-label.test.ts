import { describe, it, expect } from 'bun:test'
import { countUnread, getFolderDisplayType, getFolderLabelKey, getMoveTargets, getNavigableFolders } from '@features/mail/folder-label/folder-label'
import { createMailboxFolder } from '@tests/support/mail/create-mailbox-data'

describe('folder-label', () => {
    it('표준 폴더를 정해진 순서로 놓고 별표 폴더(YELLOW_STAR)는 목록에서 뺀다', () => {
        const folders = [
            createMailboxFolder({ id: 1, name: 'Work', type: 'custom' }),
            createMailboxFolder({ id: 2, name: 'Trash', type: 'trash' }),
            createMailboxFolder({ id: 3, name: 'YELLOW_STAR', type: 'custom' }),
            createMailboxFolder({ id: 4, name: 'INBOX', type: 'inbox' }),
            createMailboxFolder({ id: 5, name: 'Drafts', type: 'drafts' }),
        ]

        expect(getNavigableFolders(folders).map((folder) => folder.id)).toEqual([4, 5, 2, 1])
    })

    it('표준 폴더는 번역 키를, 사용자 폴더는 키 없이 원래 이름을 쓰게 한다', () => {
        expect(getFolderLabelKey(createMailboxFolder({ name: 'INBOX', type: 'inbox' }))).toBe('inbox')
        expect(getFolderLabelKey(createMailboxFolder({ name: 'YELLOW_STAR', type: 'custom' }))).toBe('starred')
        expect(getFolderLabelKey(createMailboxFolder({ name: 'Receipts', type: 'custom' }))).toBeUndefined()
        expect(getFolderDisplayType(createMailboxFolder({ name: 'YELLOW_STAR', type: 'custom' }))).toBe('starred')
    })

    it('폴더 안읽음 수를 모두 더한다', () => {
        expect(countUnread([createMailboxFolder({ unreadCount: 2 }), createMailboxFolder({ unreadCount: 5 })])).toBe(7)
        expect(countUnread([])).toBe(0)
    })

    it('메일을 옮길 폴더에서 지금 폴더와 별표 폴더를 뺀다', () => {
        const folders = [
            createMailboxFolder({ id: 1, type: 'inbox' }),
            createMailboxFolder({ id: 2, type: 'starred' }),
            createMailboxFolder({ id: 3, type: 'archive' }),
        ]

        expect(getMoveTargets(folders, 1).map(({ id }) => id)).toEqual([3])
        expect(getMoveTargets(folders).map(({ id }) => id)).toEqual([1, 3])
    })
})
