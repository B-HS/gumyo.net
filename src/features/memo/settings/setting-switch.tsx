'use client'

import type { FC } from 'react'
import { Switch } from '@sharpening/core/components/switch'
import { createSettingId } from '@shared/memo/lib/memo-route'
import { SettingsRow } from '@shared/ui/settings-row'

type SettingSwitchProps = {
    /** What the address calls it. */
    name: string
    label: string
    description: string
    isOn: boolean
    isDisabled?: boolean
    onChange: (isOn: boolean) => void
}

export const SettingSwitch: FC<SettingSwitchProps> = ({ name, label, description, isOn, isDisabled = false, onChange }) => {
    const id = createSettingId(name)

    return (
        <SettingsRow label={label} htmlFor={id} description={description} descriptionId={`${id}-hint`}>
            <Switch id={id} checked={isOn} disabled={isDisabled} aria-describedby={`${id}-hint`} onCheckedChange={onChange} />
        </SettingsRow>
    )
}
