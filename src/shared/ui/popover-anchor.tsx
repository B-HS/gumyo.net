'use client'

import { Popover as RadixPopover } from 'radix-ui'
import type { ComponentProps, FC } from 'react'

/** The element that a `Popover` stands beside, where that is not its trigger. */
export const PopoverAnchor: FC<ComponentProps<typeof RadixPopover.Anchor>> = (props) => <RadixPopover.Anchor data-slot='popover-anchor' {...props} />
