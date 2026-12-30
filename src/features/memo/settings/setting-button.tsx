'use client'

import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { SettingsRow } from '@shared/ui/settings-row'

type SettingButtonProps = { label: string; description: string; action: string; isDisabled?: boolean; onPress: () => void }

/** Something that is done from the settings rather than chosen. */
export const SettingButton: FC<SettingButtonProps> = ({ label, description, action, isDisabled = false, onPress }) => (
    <SettingsRow label={label} description={description}>
        <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={isDisabled}
            aria-label={`${label}: ${action}`}
            onClick={onPress}
            className='self-start'>
            {action}
        </Button>
    </SettingsRow>
)
