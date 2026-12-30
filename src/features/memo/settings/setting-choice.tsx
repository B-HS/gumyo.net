'use client'

import { createSettingId } from '@shared/memo/lib/memo-route'
import { SegmentedControl, type SegmentedOption } from '@shared/ui/segmented-control'
import { SettingsRow } from '@shared/ui/settings-row'

type SettingChoiceProps<T extends string> = {
    /** What the address calls it. */
    name: string
    label: string
    description: string
    options: readonly SegmentedOption<T>[]
    value: T
    onChange: (value: T) => void
}

/** One of a few, all of which are in sight. */
export const SettingChoice = <T extends string>({ name, label, description, ...choice }: SettingChoiceProps<T>) => {
    const labelId = `${createSettingId(name)}-label`

    return (
        <SettingsRow label={label} labelId={labelId} description={description} controlClassName='@3xl/settings:w-72'>
            <SegmentedControl {...choice} aria-labelledby={labelId} isFullWidth />
        </SettingsRow>
    )
}
