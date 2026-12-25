'use client'

import { Check, Copy, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'

const COPY_FEEDBACK_MS = 1500

type AiMessageActionsProps = {
    content: string
    onRegenerate?: () => void
}

export const AiMessageActions: FC<AiMessageActionsProps> = ({ content, onRegenerate }) => {
    const resetTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

    const [isCopied, setIsCopied] = useState(false)

    const t = useTranslations('mail.ai')

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content)
        } catch {
            return
        }
        clearTimeout(resetTimerRef.current)
        setIsCopied(true)
        resetTimerRef.current = setTimeout(() => setIsCopied(false), COPY_FEEDBACK_MS)
    }

    return (
        <div className='flex items-center gap-0.5 pointer-coarse:gap-5'>
            <Button
                type='button'
                variant='ghost'
                size='icon-xs'
                className='text-muted-foreground hover:text-foreground'
                onClick={handleCopy}
                aria-label={isCopied ? t('copied') : t('copy')}>
                {isCopied ? <Check /> : <Copy />}
            </Button>
            {onRegenerate && (
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    className='text-muted-foreground hover:text-foreground'
                    onClick={onRegenerate}
                    aria-label={t('regenerate')}>
                    <RotateCw />
                </Button>
            )}
        </div>
    )
}
