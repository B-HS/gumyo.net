/** A change of the tree, as the hub takes it. Text is not among them. */
export type MemoOperation =
    /** Without `parentId` the hub puts a page into the default folder, for a device that has not read the folders yet. */
    | { type: 'page.create'; page: { id: string; kind: 'page' | 'folder'; parentId?: string | null; position?: string; title: string } }
    | { type: 'page.update'; pageId: string; changes: { title?: string; isPinned?: boolean } }
    | { type: 'page.move'; pageId: string; parentId: string | null; position: string }
    | { type: 'page.favorite'; pageId: string; position: string | null }
    | { type: 'page.trash'; pageId: string }
    | { type: 'page.restore'; pageId: string }

/** A change that the hub may not have yet. `id` lets it happen once however often it is sent. */
export type QueuedOperation = { id: string; order: number; changedAt: string; operation: MemoOperation }
