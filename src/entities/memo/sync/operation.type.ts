import type { MemoView, MemoViewPreference } from '@entities/memo/database/database.schema'
import type { RelationChange } from '@entities/memo/database/relation-change'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** A change of the tree, as the hub takes it. Text is not among them. */
export type MemoOperation =
    /** Without `parentId` the hub puts a page into the default folder, for a device that has not read the folders yet. */
    | {
          type: 'page.create'
          page: { id: string; kind: MemoPage['kind']; parentId?: string | null; position?: string; title: string } & Partial<
              Pick<MemoPage, 'filter' | 'isTemplate'>
          > & { sourceId?: string; values?: MemoValueChanges }
      }
    | {
          type: 'page.update'
          pageId: string
          changes: Partial<Pick<MemoPage, 'title' | 'icon' | 'cover' | 'isPinned' | 'isReadOnly' | 'isTemplate' | 'style' | 'filter' | 'ownerId'>> & {
              /** The hub writes down who has checked it and when. */
              verification?: { until: string | null } | null
          }
      }
    | { type: 'page.move'; pageId: string; parentId: string | null; position: string }
    | { type: 'page.favorite'; pageId: string; position: string | null }
    | { type: 'page.trash'; pageId: string }
    | { type: 'page.restore'; pageId: string }
    /** Changes what a row has in some properties, and leaves the others alone. */
    | { type: 'value.set'; pageId: string; values: MemoValueChanges }
    /** Lets relations of a row lead to more or fewer rows. The others stay, whoever has added them. */
    | { type: 'relation.change'; pageId: string; values: Readonly<Record<string, RelationChange>> }
    | { type: 'view.update'; viewId: string; changes: Partial<Pick<MemoView, 'name' | 'type' | 'config' | 'position'>> }
    /** What the user has chosen only for themselves. `null` goes back to what the view says. */
    | { type: 'preference.set'; viewId: string; preference: MemoViewPreference | null }
    /** Takes everything below the page along. */
    | { type: 'page.archive'; pageId: string }
    | { type: 'page.unarchive'; pageId: string }

/** A change that the hub may not have yet. `id` lets it happen once however often it is sent. */
export type QueuedOperation = { id: string; order: number; changedAt: string; operation: MemoOperation }
