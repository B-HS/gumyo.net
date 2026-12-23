import type { FC } from 'react'
import { PostLine } from '@/features/community/post-line'
import type { PostListProps } from '@/features/community/post-list'

export const PostLines: FC<Omit<PostListProps, 'className'>> = ({ posts, showBoard, emptyLabel }) => {
    if (posts.length === 0) return <p className='bg-card p-6 text-center text-xs text-muted-foreground'>{emptyLabel}</p>

    return (
        <ul className='flex flex-col gap-px bg-seam'>
            {posts.map((post) => (
                <li key={post.id}>
                    <PostLine post={post} showBoard={showBoard} />
                </li>
            ))}
        </ul>
    )
}
