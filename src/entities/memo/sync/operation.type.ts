import type { MemoPage } from '@entities/memo/page/page.schema'

/** A change of the tree, as the hub takes it. Text is not among them. */
export type MemoOperation =
    /** Without `parentId` the hub puts a page into the default folder, for a device that has not read the folders yet. */
    | {
          type: 'page.create'
          page: { id: string; kind: MemoPage['kind']; parentId?: string | null; position?: string; title: string } & Partial<Pick<MemoPage, 'filter'>>
      }
    | { type: 'page.update'; pageId: string; changes: Partial<Pick<MemoPage, 'title' | 'isPinned' | 'style' | 'filter'>> }
    | { type: 'page.move'; pageId: string; parentId: string | null; position: string }
    | { type: 'page.favorite'; pageId: string; position: string | null }
    | { type: 'page.trash'; pageId: string }
    | { type: 'page.restore'; pageId: string }
    /** Takes everything below the page along. */
    | { type: 'page.archive'; pageId: string }
    | { type: 'page.unarchive'; pageId: string }

/** A change that the hub may not have yet. `id` lets it happen once however often it is sent. */
export type QueuedOperation = { id: string; order: number; changedAt: string; operation: MemoOperation }
