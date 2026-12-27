'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MODERATION_VIEWS, type ModerationView } from '@shared/trip/constants/community'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type ModerationViewFilterProps = { value: ModerationView; onChange: (value: ModerationView) => void }

export const ModerationViewFilter: FC<ModerationViewFilterProps> = ({ value, onChange }) => {
    const t = useTranslations('community.admin.views')

    return (
        <SegmentedControl
            variant='flush'
            aria-label={t('aria')}
            options={MODERATION_VIEWS.map((view) => ({ value: view, label: t(view) }))}
            value={value}
            onChange={onChange}
        />
    )
}
