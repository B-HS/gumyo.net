import { Archive, FilePen, Folder, Inbox, type LucideIcon, Send, Star, Trash2, TriangleAlert } from 'lucide-react'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'

type FolderType = MailboxFolder['type']

/** Name of the folder that Gmail keeps for its yellow star. It arrives as a custom folder. */
const GMAIL_STAR_FOLDER_NAME = 'YELLOW_STAR'

const FOLDER_ORDER = ['inbox', 'starred', 'drafts', 'sent', 'trash', 'spam', 'archive', 'custom'] as const satisfies FolderType[]

export const FOLDER_ICON: Record<FolderType, LucideIcon> = {
    inbox: Inbox,
    starred: Star,
    sent: Send,
    drafts: FilePen,
    trash: Trash2,
    spam: TriangleAlert,
    archive: Archive,
    custom: Folder,
}

export const getFolderDisplayType = ({ name, type }: MailboxFolder) => (name === GMAIL_STAR_FOLDER_NAME ? 'starred' : type)

/** Returns the key below `mail` in the messages. A custom folder has none and shows its own name. */
export const getFolderLabelKey = (folder: MailboxFolder) => {
    const type = getFolderDisplayType(folder)
    return type === 'custom' ? undefined : type
}

/** Folders of the sidebar in their fixed order. The starred folder is left out. */
export const getNavigableFolders = (folders: MailboxFolder[]) =>
    folders
        .filter((folder) => getFolderDisplayType(folder) !== 'starred')
        .toSorted((a, b) => FOLDER_ORDER.indexOf(getFolderDisplayType(a)) - FOLDER_ORDER.indexOf(getFolderDisplayType(b)))

export const countUnread = (folders: MailboxFolder[]) => folders.reduce((sum, { unreadCount }) => sum + unreadCount, 0)

/** Folders that a message of `currentFolderId` can move to. */
export const getMoveTargets = (folders: MailboxFolder[], currentFolderId?: number) =>
    folders.filter(({ id, type }) => id !== currentFolderId && type !== 'starred')
