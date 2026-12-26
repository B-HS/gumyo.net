import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { AI_SETTINGS_PATH } from '@shared/rbms/constants/route'
import { EmptyState } from '@shared/ui/empty-state'

export type AiSetupNoticeProps = { reason: 'no_key' | 'no_model' }

/** Sends the player to the settings for a key or a model. */
export const AiSetupNotice: FC<AiSetupNoticeProps> = ({ reason }) => {
    const t = useTranslations('pages.ai.setup')

    return (
        <EmptyState
            size='section'
            title={t(`${reason}.title`)}
            description={t(`${reason}.description`)}
            action={
                <Button asChild size='sm'>
                    <Link href={AI_SETTINGS_PATH}>{t(`${reason}.action`)}</Link>
                </Button>
            }
        />
    )
}
