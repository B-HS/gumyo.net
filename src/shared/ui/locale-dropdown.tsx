'use client'

import { Languages } from 'lucide-react'
import { useState, type ComponentProps, type FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { formatLabel } from '@sharpening/core/lib/labels'
import { LOCALE_NAME, LOCALE_OPTIONS, type Locale } from '@shared/i18n/locale'
import { BarIconButton, type BarIconButtonProps } from '@shared/ui/bar-icon-button'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

export type LocaleDropdownProps = Pick<BarIconButtonProps, 'line' | 'isWide' | 'tooltipSide' | 'className'> &
    Pick<ComponentProps<typeof DropdownMenuContent>, 'align' | 'side'> & {
        value: Locale
        label: string
        menuLabel: string
        isPending?: boolean
        onChange: (locale: Locale) => void
    }

export const LocaleDropdown: FC<LocaleDropdownProps> = ({
    value,
    label,
    menuLabel,
    isPending = false,
    align = 'end',
    side = 'bottom',
    onChange,
    ...props
}) => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <DropdownMenu open={isOpen} onOpenChange={(nextOpen) => setIsOpen(nextOpen && !isPending)}>
            <DropdownMenuTrigger asChild data-slot='locale-dropdown'>
                <BarIconButton label={formatLabel(label, { current: LOCALE_NAME[value] })} isBusy={isPending} {...props}>
                    <Languages aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={align} side={side}>
                <RadioMenuGroup aria-label={menuLabel} value={value} options={LOCALE_OPTIONS} onChange={onChange} />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
