'use client'

import type { FC, PropsWithChildren } from 'react'
import { Collapsible, CollapsibleContent } from '@sharpening/core/components/collapsible'
import { CollapsibleBar } from '@shared/ui/collapsible-bar'

export type LogInfoCollapsibleProps = PropsWithChildren<{ label: string }>

export const LogInfoCollapsible: FC<LogInfoCollapsibleProps> = ({ label, children }) => (
    <Collapsible>
        <CollapsibleBar data-slot='log-profile-toggle' className='border-t border-border'>
            {label}
        </CollapsibleBar>
        <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
)
