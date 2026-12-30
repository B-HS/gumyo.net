import type { AdminMailFolder } from '@entities/gumyo/mail-account/mail-account.schema'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import type { PairedListItem } from '@features/gumyo/paired-list/paired-list'
import { CountText } from '@shared/ui/count-text'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

type MailFolderListOptions = Pick<PairedListItem, 'placeholder' | 'foot'> & {
    /** Folders of any user tell when the last mail came. Own folders do not. */
    folders: readonly (AdminMailFolder | MailboxFolder)[]
}

/** Creates the list of folders for `PairedList`, with how much mail each one holds. */
export const createMailFolderList = ({ folders, ...list }: MailFolderListOptions): PairedListItem => ({
    ...list,
    id: 'folders',
    title: '폴더',
    count: list.placeholder ? undefined : folders.length,
    emptyTitle: '받아 둔 폴더가 없습니다.',
    rows: folders.map((folder) => (
        <ListRow
            key={folder.id}
            title={folder.name}
            isWrapped
            trailing={
                <>
                    {folder.unreadCount > 0 ? <CountText label='안 읽음' value={folder.unreadCount} /> : null}
                    <CountText label='전체' value={folder.messageCount} />
                    {'lastReceivedAt' in folder && folder.lastReceivedAt !== null ? (
                        <Timestamp value={folder.lastReceivedAt} format='date' titlePrefix='마지막 수신' />
                    ) : null}
                </>
            }
        />
    )),
})
