import type { FC, PropsWithChildren } from 'react'
import { PostHeader, type PostHeaderProps } from '@features/board/post-header'
import { TagBadges } from '@shared/ui/tag-badges'

export type ArticleDocumentProps = PropsWithChildren<
    Pick<PostHeaderProps, 'title' | 'badges' | 'facts'> & { keywords?: readonly string[]; lang?: string }
>

/** Page of one article or report below its title bar. The keywords come after the body. */
export const ArticleDocument: FC<ArticleDocumentProps> = ({ title, badges, facts, keywords = [], lang, children }) => (
    <article data-slot='article-document' lang={lang} className='flex min-w-0 flex-1 flex-col bg-card'>
        <PostHeader title={title} badges={badges} facts={facts} className='border-b border-border' />
        <div className='flex min-w-0 flex-col gap-10 p-4 sm:p-6'>
            {children}
            {keywords.length > 0 ? (
                <TagBadges label='키워드' tags={[...new Set(keywords)].map((keyword) => ({ id: keyword, label: keyword }))} />
            ) : null}
        </div>
    </article>
)
