'use client'

import type { ComponentProps, FC } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { SITE_LINK_ICONS, type SiteLinkIcon, siteLinkIconSchema } from '@entities/site-settings/site-link.schema'
import { SITE_LINK_ICON_COMPONENT } from '@entities/site-settings/site-link-icon.constant'

export type SiteLinkIconSelectProps = Pick<ComponentProps<typeof SelectTrigger>, 'ref' | 'aria-invalid' | 'aria-describedby'> & {
    /** `null` shows `placeholder` until an icon is picked. */
    value: SiteLinkIcon | null
    label: string
    placeholder?: string
    isDisabled?: boolean
    onChange: (icon: SiteLinkIcon) => void
}

export const SiteLinkIconSelect: FC<SiteLinkIconSelectProps> = ({ value, label, placeholder, isDisabled = false, onChange, ...triggerProps }) => {
    const handleValueChange = (nextValue: string) => {
        const { data: icon } = siteLinkIconSchema.safeParse(nextValue)
        if (icon) onChange(icon)
    }

    return (
        <Select value={value ?? ''} disabled={isDisabled} onValueChange={handleValueChange}>
            <SelectTrigger
                {...triggerProps}
                data-slot='site-link-icon-select'
                aria-label={`${label}, ${value ?? placeholder ?? ''}`}
                className='min-w-0 flex-1 [&>span]:min-w-0'>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent className='max-w-(--radix-select-content-available-width)'>
                {SITE_LINK_ICONS.map((icon) => {
                    const Icon = SITE_LINK_ICON_COMPONENT[icon]

                    return (
                        <SelectItem key={icon} value={icon}>
                            <span className='flex min-w-0 items-center gap-2'>
                                <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                <span className='truncate font-mono text-2xs leading-normal in-data-[slot=site-link-icon-select]:@max-3xl/settings:hidden'>
                                    {icon}
                                </span>
                            </span>
                        </SelectItem>
                    )
                })}
            </SelectContent>
        </Select>
    )
}
