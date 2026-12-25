import { z } from 'zod'
import { EDITOR_BACKUP_KEY_PREFIX, NEW_POST_BACKUP_KEY } from '@features/blog/editor/editor.constant'
import type { EditorBackup } from '@features/blog/editor/editor.type'
import { EDITOR_DRAFT_SCHEMA } from '@features/blog/editor/editor-draft.schema'
import { isoDateStringSchema } from '@shared/api/api-envelope'
import { readStoredValue, removeStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const editorBackupSchema = z.object({
    values: EDITOR_DRAFT_SCHEMA,
    savedAt: isoDateStringSchema,
    createKey: z.uuid().optional().catch(undefined),
})

const toStorageKey = (postId: number | null) => `${EDITOR_BACKUP_KEY_PREFIX}${postId ?? NEW_POST_BACKUP_KEY}`

/**
 * Keeps the editor input in `localStorage` (`bblog:editor-backup:{postId | new}`) so a failed save survives a reload.
 * No call throws. When the browser refuses to store the value, it stays in memory until the page is closed.
 */
export const EDITOR_BACKUP_STORAGE = {
    read: (postId: number | null) => parseStoredJson(readStoredValue(toStorageKey(postId)), editorBackupSchema),
    write: (postId: number | null, backup: EditorBackup) => writeStoredValue(toStorageKey(postId), JSON.stringify(backup)),
    remove: (postId: number | null) => removeStoredValue(toStorageKey(postId)),
} as const
