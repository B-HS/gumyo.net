'use client'

import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import type { CheckerMode } from '@shared/iidx-rank/constants/checker'
import { SegmentedControl } from '@shared/ui/segmented-control'

type CheckerModeToggleProps = {
    value: CheckerMode
    isDisabled?: boolean
    onValueChange?: (value: CheckerMode) => void
}

export const CheckerModeToggle: FC<CheckerModeToggleProps> = ({ value, isDisabled = false, onValueChange }) => {
    const t = useTranslations('checker')

    return (
        <SegmentedControl<CheckerMode>
            variant='flush'
            aria-label={t('modeLabel')}
            options={[
                { value: 'normal', label: t('normalModeShort') },
                { value: 'hard', label: t('hardModeShort') },
            ]}
            value={value}
            disabled={isDisabled}
            onChange={(mode) => onValueChange?.(mode)}
        />
    )
}
