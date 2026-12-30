import {
    ACTIVITY_KINDS,
    type MemoActivity,
    type MemoActivityKind,
    type MemoHistoryEntry,
    type MemoVersion,
} from '@entities/memo/history/history.schema'
import { toDateOnly } from '@shared/lib/date-only'

export type MemoHistoryRow =
    | { type: 'now'; id: string; time: string }
    | { type: 'version'; id: string; time: string; version: MemoVersion }
    | { type: 'activity'; id: string; time: string; activity: MemoActivity & { kind: MemoActivityKind } }

export type MemoHistoryDay = { day: string; rows: readonly MemoHistoryRow[] }

const APP_SOURCE = 'app'

const isKnown = (activity: MemoActivity): activity is MemoActivity & { kind: MemoActivityKind } =>
    ACTIVITY_KINDS.some((kind) => kind === activity.kind)

const NOW_ID = 'now'

/** What the list shows, with the memo as it is now at the top. Writing in the app is told by the versions that it leaves, so only programs that write are named. */
export const createHistoryRows = (entries: readonly MemoHistoryEntry[], editedAt: string): readonly MemoHistoryRow[] => {
    const rows = entries.flatMap((entry): MemoHistoryRow[] => {
        if (entry.type === 'version') return [{ type: 'version', id: entry.id, time: entry.createdAt, version: entry }]
        if (!isKnown(entry) || (entry.kind === 'edited' && entry.source === APP_SOURCE)) return []
        return [{ type: 'activity', id: `${entry.kind}-${entry.startedAt}`, time: entry.endedAt, activity: entry }]
    })
    const lastTime = rows[0]?.time ?? ''
    return [{ type: 'now', id: NOW_ID, time: Date.parse(lastTime) > Date.parse(editedAt) ? lastTime : editedAt }, ...rows]
}

/** Puts the rows under the days of the browser. */
export const groupHistoryByDay = (rows: readonly MemoHistoryRow[]): readonly MemoHistoryDay[] =>
    [...Map.groupBy(rows, ({ time }) => toDateOnly(new Date(time)))].map(([day, items]) => ({ day, rows: items }))

/** The version that a version is compared with, which is the one before it. */
export const findVersionBefore = (entries: readonly MemoHistoryEntry[], versionId: string) => {
    const versions = entries.filter((entry) => entry.type === 'version')
    const index = versions.findIndex(({ id }) => id === versionId)
    return index < 0 ? undefined : versions[index + 1]
}

/** A version and those before it, the newest first. */
export const listVersionsUpTo = (entries: readonly MemoHistoryEntry[], versionId: string): readonly MemoVersion[] => {
    const versions = entries.filter((entry) => entry.type === 'version')
    const index = versions.findIndex(({ id }) => id === versionId)
    return index === -1 ? [] : versions.slice(index)
}
