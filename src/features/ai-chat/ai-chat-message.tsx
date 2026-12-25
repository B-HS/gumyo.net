import type { FC } from 'react'
import { Bubble } from '@sharpening/core/components/bubble'
import { cn } from '@sharpening/core/lib/cn'
import { AiChatMarkdown, type AiChatMarkdownProps } from '@features/ai-chat/ai-chat-markdown'

export type AiChatMessageItem = { id: string; role: 'user' | 'assistant'; content: string }

export type AiChatMessageProps = {
    message: AiChatMessageItem
    roleLabel: string
    markdownLabels: AiChatMarkdownProps['labels']
}

const MARKDOWN_IMAGE_PATTERN = /!\[([^\]]*)\]\([^)]*\)/g
const BUBBLE_CLASS = 'w-fit max-w-[min(85%,40rem)] wrap-anywhere'
const MARKDOWN_CLASS = [
    'min-w-0 gap-2 text-xs [&>*]:mt-0',
    '[&_p]:text-xs [&_ul]:text-xs [&_ol]:text-xs',
    '[&_:is(h1,h2,h3)]:text-sm [&_:is(h4,h5,h6)]:text-xs [&_:is(h1,h2,h3,h4,h5,h6)]:mt-3',
    '[&_:is(h1,h2,h3,h4,h5,h6)>a]:hidden',
]

const stripMarkdownImages = (content: string): string => {
    const stripped = content.replace(MARKDOWN_IMAGE_PATTERN, '$1')
    return stripped === content ? content : stripMarkdownImages(stripped)
}

/**
 * One chat bubble. Questions keep their text as typed, and answers are Markdown without images, because an image address could carry private data out.
 * `markdownLabels` is required, because the `Markdown` of Sharpening does not read the `LocaleProvider` and falls back to Korean.
 */
export const AiChatMessage: FC<AiChatMessageProps> = ({ message: { role, content }, roleLabel, markdownLabels }) => {
    const isQuestion = role === 'user'

    return (
        <Bubble data-slot='ai-chat-message' roleVariant={role} className={cn(BUBBLE_CLASS, isQuestion && 'ms-auto whitespace-pre-wrap')}>
            <span className='sr-only'>{roleLabel}</span>
            {isQuestion ? content : <AiChatMarkdown content={stripMarkdownImages(content)} labels={markdownLabels} className={cn(MARKDOWN_CLASS)} />}
        </Bubble>
    )
}
