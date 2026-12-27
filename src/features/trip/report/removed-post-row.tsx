import type { FC } from 'react'
import type { RemovedPost } from '@entities/trip/community/community.type'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { UndoButton, type UndoButtonProps } from '@features/trip/report/undo-button'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

export type RemovedPostRowProps = Omit<UndoButtonProps, 'target'> & { post: RemovedPost }

/** A post that an administrator deleted. Nobody can open it, so the row shows how it begins. */
export const RemovedPostRow: FC<RemovedPostRowProps> = ({ post, ...undoProps }) => (
    <ListRow
        title={post.title}
        description={
            <span className='flex min-w-0 items-center gap-2'>
                <span className='min-w-0 truncate'>{post.excerpt}</span>
                <span className='max-w-32 shrink-0 truncate'>
                    <PostAuthorName author={post.author} />
                </span>
                <Timestamp value={post.removedAt} />
            </span>
        }
        action={<UndoButton {...undoProps} target={post.title} />}
    />
)
