import { type Editor, Extension } from '@tiptap/core'

declare module '@tiptap/core' {
    interface Storage {
        bodyOwner: { pageId: string }
    }
}

/** Tells an editor whose text it writes. In a copy of a synced block that is another memo than the one on the screen. */
export const createBodyOwner = (pageId: string) => Extension.create({ name: 'bodyOwner', addStorage: () => ({ pageId }) })

export const getBodyOwner = (editor: Editor) => editor.storage.bodyOwner.pageId
