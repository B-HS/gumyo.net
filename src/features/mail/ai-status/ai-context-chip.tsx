import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Spinner } from '@sharpening/core/components/spinner'
import type { MailContextState } from '@entities/mail/ai-session/ai-session.schema'

export type AiContextChipProps = {
    state: MailContextState
    isCollecting: boolean
}

/** Shows which mails the assistant reads with the next question. */
export const AiContextChip: FC<AiContextChipProps> = ({ state, isCollecting }) => {
    const t = useTranslations('mail.ai.context')

    const getLabel = () => {
        if (state.kind === 'thread') return t('thread', { count: state.count })
        if (state.kind === 'domain') return t('domain', { domain: state.domain, count: state.count })
        if (state.kind === 'folder') return t('folder', { folder: state.folderName })
        return t('none')
    }

    if (isCollecting) {
        return (
            <Badge variant='secondary' className='max-w-full'>
                <Spinner aria-hidden='true' label={t('collecting')} className='size-3' />
                <span className='truncate leading-normal'>{t('collecting')}</span>
            </Badge>
        )
    }

    return (
        <Badge variant={state.kind === 'none' ? 'outline' : 'secondary'} className='max-w-full'>
            <span className='truncate leading-normal'>{getLabel()}</span>
        </Badge>
    )
}
