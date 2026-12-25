'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Label } from '@sharpening/core/components/label'
import { Switch } from '@sharpening/core/components/switch'

export type TripVisibilityToggleProps = {
    isPublic: boolean
    isPending: boolean
    onChange: (isPublic: boolean) => void
}

const SWITCH_ID = 'trip-visibility-toggle'

export const TripVisibilityToggle: FC<TripVisibilityToggleProps> = ({ isPublic, isPending, onChange }) => {
    const t = useTranslations('tripViewer')

    return (
        <div data-visibility={isPublic ? 'public' : 'private'} className='flex shrink-0 items-center gap-2 border-s border-border px-3'>
            <Switch id={SWITCH_ID} checked={isPublic} disabled={isPending} onCheckedChange={onChange} />
            <Label htmlFor={SWITCH_ID} className='cursor-pointer self-stretch whitespace-nowrap max-sm:sr-only'>
                <span aria-live='polite'>
                    {t('visibilityLabel')}: {t(isPublic ? 'visibilityPublic' : 'visibilityPrivate')}
                </span>
            </Label>
        </div>
    )
}
