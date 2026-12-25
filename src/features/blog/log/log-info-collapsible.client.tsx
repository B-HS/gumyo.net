'use client'

import { ChevronDown } from 'lucide-react'
import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'

export type LogInfoCollapsibleProps = PropsWithChildren<{ label: string }>

export const LogInfoCollapsible: FC<LogInfoCollapsibleProps> = ({ label, children }) => (
    <Collapsible>
        <CollapsibleTrigger asChild>
            <Button
                type='button'
                variant='ghost'
                size='bar'
                data-slot='log-profile-toggle'
                className='h-9 w-full justify-between border-t border-border px-3.5 text-muted-foreground hover:text-foreground'>
                {label}
                <ChevronDown aria-hidden='true' />
            </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
)
