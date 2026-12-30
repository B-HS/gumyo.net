'use client'

import { BotMessageSquare } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Empty } from '@sharpening/core/components/empty'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type AiEmptyProps = {
    hasContext: boolean
    onSelectSuggestion: (text: string) => void
}

export const AiEmpty: FC<AiEmptyProps> = ({ hasContext, onSelectSuggestion }) => {
    const t = useTranslations('mail.ai')
    const suggestions = [t('suggestions.summarize'), t('suggestions.draftReply'), t('suggestions.actionItems'), t('suggestions.keyQuestions')]

    return (
        <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
            <Empty
                className='flex-1 bg-background'
                icon={<BotMessageSquare aria-hidden='true' className='size-6' />}
                title={t('startTitle')}
                description={hasContext ? t('emptyHint') : t('emptyNoContext')}
            />
            {hasContext && (
                <ul className='flex flex-col border-t border-border'>
                    {suggestions.map((suggestion) => (
                        <li key={suggestion} className='border-b border-border last:border-b-0'>
                            <button
                                type='button'
                                onClick={() => onSelectSuggestion(suggestion)}
                                className='flex h-9 w-full items-center px-3 text-start text-xs text-foreground transition-colors hover:bg-muted/60 focus-visible:-outline-offset-1'>
                                <span className='truncate leading-normal'>{suggestion}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </ScrollFrame>
    )
}
