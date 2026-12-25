import type { FC } from 'react'
import type { PostAuthor as Author } from '@entities/trip/community/community.type'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { AuthorChip } from '@shared/ui/author-chip'
import { Timestamp } from '@shared/ui/timestamp'

export type PostAuthorProps = { author: Omit<Author, 'id'>; createdAt?: string; className?: string }

export const PostAuthor: FC<PostAuthorProps> = ({ author, createdAt, className }) => (
    <AuthorChip
        name={author.name}
        avatarUrl={author.image}
        title={<PostAuthorName author={author} />}
        meta={createdAt === undefined ? undefined : <Timestamp value={createdAt} />}
        className={className}
    />
)
