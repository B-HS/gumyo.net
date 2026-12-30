import type { MemoThread, ThreadPlace } from '@entities/memo/comment/comment.schema'

/** What people say about the properties of a row. `onStart` is only there for those who can say something. */
export type PropertyTalk = {
    threads: readonly MemoThread[]
    onOpen: (threadId: string) => void
    onStart?: (place: ThreadPlace) => void
}
