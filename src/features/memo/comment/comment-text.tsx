'use client'

import { useTranslations } from 'next-intl'
import type { FC, MouseEvent } from 'react'
import { splitCommentFiles } from '@entities/memo/comment/comment-files'
import { isMentionLink } from '@entities/memo/comment/mention-text'
import { AiChatMarkdown } from '@features/ai-chat/ai-chat-markdown'
import { stripMarkdownImages } from '@features/ai-chat/strip-markdown-images'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'
import { CommentFiles } from '@features/memo/comment/comment-files'
import { isMemoLink } from '@features/memo/body-schema/body-link'

const SINGLE_BREAK = /(?<!\n)\n(?!\n)/g

const TEXT_CLASS = [
    'wrap-anywhere',
    '[&_a[href^="/app/u/"]]:cursor-default [&_a[href^="/app/u/"]]:font-medium [&_a[href^="/app/u/"]]:text-foreground [&_a[href^="/app/u/"]]:no-underline',
    '[&_a[href^="/app/u/"]]:bg-muted [&_a[href^="/app/u/"]]:px-0.5',
].join(' ')

/** The words of a comment. Whoever is called in it stands out, a link to another memo opens here, and files stand below. */
export const CommentText: FC<{ text: string }> = ({ text: written }) => {
    const t = useTranslations('memo')
    const { text, files } = splitCommentFiles(written)

    const handleClick = (event: MouseEvent) => {
        const href = event.target instanceof Element ? event.target.closest('a')?.getAttribute('href') : undefined
        if (href == null || !(isMentionLink(href) || isMemoLink(href))) return
        event.preventDefault()
        openBodyLink(href)
    }

    return (
        <div onClickCapture={handleClick} className='min-w-0'>
            {text === '' ? null : (
                <AiChatMarkdown
                    content={stripMarkdownImages(text).replaceAll(SINGLE_BREAK, '  \n')}
                    labels={{ checked: t('askChecked'), unchecked: t('askUnchecked') }}
                    size='comment'
                    className={TEXT_CLASS}
                />
            )}
            <CommentFiles files={files} />
        </div>
    )
}
