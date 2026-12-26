'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { toast } from 'sonner'
import { useSaveAiShareSetting } from '@entities/rbms/ai-play/ai-play.query'
import { aiShareSettingQueryOptions } from '@entities/rbms/ai-play/ai-play.query-options'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { SwitchField } from '@shared/ui/switch-field'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

/** Whether players who are rivals of each other may compare a play of mine with theirs, segment by segment. It is off until turned on. */
export const RivalSharingPanel: FC = () => {
    const t = useTranslations('settings.rivalSharingPanel')
    const switchId = useId()
    const { data, isError, isFetching, refetch } = useQuery(aiShareSettingQueryOptions())
    const save = useSaveAiShareSetting()

    const handleChange = (isShared: boolean) => save.mutate(isShared, { onSuccess: () => toast.success(t(isShared ? 'enabled' : 'disabled')) })

    const renderContent = () => {
        if (data)
            return (
                <SwitchField
                    id={switchId}
                    label={t('label')}
                    description={t('description')}
                    checked={data.rival_segments}
                    disabled={save.isPending}
                    fieldClassName='p-3.5'
                    onCheckedChange={handleChange}
                />
            )

        if (isError) return <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
        return <ListSkeleton label={t('loading')} count={1} variant='double' hasClosingLine={false} />
    }

    return <Section title={t('title')}>{renderContent()}</Section>
}
