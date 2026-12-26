import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import type { AiInterpretationMeta as AiInterpretationMetaData } from '@entities/rbms/ai/ai.schema'
import { AiFailureNotice } from '@features/rbms/ai/ai-failure-notice'
import { AiInterpretationMeta } from '@features/rbms/ai/ai-interpretation-meta'
import { BusyButton } from '@shared/ui/busy-button'

export type AiInterpretSectionProps = PropsWithChildren<{
    label: string
    /** How the shown answer was made, or `null` while there is none. */
    meta: AiInterpretationMetaData | null
    isPending: boolean
    error: unknown
    isBlocked: boolean
    onInterpret: () => void
}>

/** The AI half of a panel: the button that asks once, the failure, and the answer with how it was made. Nothing runs by itself. */
export const AiInterpretSection: FC<AiInterpretSectionProps> = ({ label, meta, isPending, error, isBlocked, onInterpret, children }) => {
    const t = useTranslations('pages.ai.interpret')

    return (
        <section data-slot='ai-interpret-section' aria-label={label} className='flex min-w-0 flex-col gap-2 border-t border-border pt-3.5'>
            <div className='flex flex-wrap items-center gap-2'>
                <BusyButton type='button' isBusy={isPending} busyLabel={t('generating')} disabled={isBlocked} onClick={onInterpret}>
                    {meta ? t('regenerate') : t('generate')}
                </BusyButton>
                <span className='text-2xs leading-4 break-keep text-muted-foreground'>{t('hint')}</span>
            </div>
            {error ? <AiFailureNotice error={error} /> : null}
            {meta ? <AiInterpretationMeta meta={meta} /> : null}
            {children}
        </section>
    )
}
