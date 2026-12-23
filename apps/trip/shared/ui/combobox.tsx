'use client'

import { Combobox as ComboboxPrimitive } from '@base-ui/react'
import { Button } from '@sharpening/core/components/button'
import { InputGroup } from '@sharpening/core/components/input-group'
import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@/shared/lib/utils'

export const Combobox = ComboboxPrimitive.Root

type ComboboxInputProps = Omit<ComboboxPrimitive.Input.Props, 'className'> & {
    className?: string
    showClear?: boolean
}

export const ComboboxInput: FC<ComboboxInputProps> = ({ className, disabled = false, showClear = false, ...props }) => (
    <InputGroup className={cn('group/input-group', className)}>
        <ComboboxPrimitive.Input
            data-slot='input'
            disabled={disabled}
            className='min-w-0 flex-1 bg-transparent px-2.5 text-xs outline-none placeholder:text-muted-foreground disabled:opacity-40'
            {...props}
        />
        <ComboboxPrimitive.Trigger
            disabled={disabled}
            render={<Button type='button' variant='ghost' size='icon-xs' />}
            className='my-auto me-1 text-muted-foreground group-has-data-[slot=combobox-clear]/input-group:hidden'>
            <ChevronDownIcon aria-hidden />
        </ComboboxPrimitive.Trigger>
        {showClear && (
            <ComboboxPrimitive.Clear
                data-slot='combobox-clear'
                disabled={disabled}
                render={<Button type='button' variant='ghost' size='icon-xs' />}
                className='my-auto me-1 text-muted-foreground'>
                <XIcon aria-hidden />
            </ComboboxPrimitive.Clear>
        )}
    </InputGroup>
)

const POPUP_OFFSET_PX = 4

export const ComboboxContent: FC<Omit<ComboboxPrimitive.Popup.Props, 'className'>> = (props) => (
    <ComboboxPrimitive.Portal>
        <ComboboxPrimitive.Positioner side='bottom' sideOffset={POPUP_OFFSET_PX} align='start' className='isolate z-50'>
            <ComboboxPrimitive.Popup
                data-slot='combobox-content'
                className='group/combobox-content max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) overflow-hidden border border-border bg-popover text-popover-foreground shadow-lg'
                {...props}
            />
        </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
)

export const ComboboxList: FC<Omit<ComboboxPrimitive.List.Props, 'className'>> = (props) => (
    <ComboboxPrimitive.List
        data-slot='combobox-list'
        className='max-h-[min(16rem,var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0'
        {...props}
    />
)

export const ComboboxItem: FC<Omit<ComboboxPrimitive.Item.Props, 'className'>> = ({ children, ...props }) => (
    <ComboboxPrimitive.Item
        data-slot='combobox-item'
        className='relative flex min-h-7 w-full cursor-default items-center gap-2 rounded-sm py-1 ps-2 pe-8 text-xs outline-none select-none data-highlighted:bg-muted'
        {...props}>
        {children}
        <ComboboxPrimitive.ItemIndicator render={<span className='pointer-events-none absolute end-2 flex size-4 items-center justify-center' />}>
            <CheckIcon className='size-3.5' aria-hidden />
        </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
)

export const ComboboxEmpty: FC<Omit<ComboboxPrimitive.Empty.Props, 'className'>> = (props) => (
    <ComboboxPrimitive.Empty
        data-slot='combobox-empty'
        className='hidden w-full justify-center py-3 text-center text-xs text-muted-foreground group-data-empty/combobox-content:flex'
        {...props}
    />
)
