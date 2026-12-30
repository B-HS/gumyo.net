'use client'

import { Copy, RotateCw } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { copyText } from '@shared/lib/copy-text'

export type AiChatAnswerActionsProps = {
    content: string
    labels: { copy: string; copied: string; copyFailed: string; regenerate?: string }
    onRegenerate?: () => void
}

const ACTION_CLASS = 'text-muted-foreground hover:text-foreground'

/** Icon buttons below a finished answer. The result of copying is told in a toast. */
export const AiChatAnswerActions: FC<AiChatAnswerActionsProps> = ({ content, labels, onRegenerate }) => (
    <div data-slot='ai-chat-answer-actions' className='-mt-2 flex items-center gap-0.5 pointer-coarse:gap-5'>
        <Button
            type='button'
            variant='ghost'
            size='icon-xs'
            aria-label={labels.copy}
            title={labels.copy}
            className={ACTION_CLASS}
            onClick={() => copyText(content, { success: labels.copied, error: labels.copyFailed })}>
            <Copy aria-hidden='true' />
        </Button>
        {onRegenerate && labels.regenerate ? (
            <Button
                type='button'
                variant='ghost'
                size='icon-xs'
                aria-label={labels.regenerate}
                title={labels.regenerate}
                className={ACTION_CLASS}
                onClick={onRegenerate}>
                <RotateCw aria-hidden='true' />
            </Button>
        ) : null}
    </div>
)
