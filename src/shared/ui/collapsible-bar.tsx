import type { ComponentProps, FC } from 'react'
import { ChevronDown } from 'lucide-react'
import { CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { cn } from '@sharpening/core/lib/cn'

type CollapsibleBarProps = Omit<ComponentProps<typeof CollapsibleTrigger>, 'asChild'>

/** 36px bar that opens and closes the section below it. The arrow at its end is left out while `disabled`, when there is nothing to open. */
export const CollapsibleBar: FC<CollapsibleBarProps> = ({ className, children, disabled, ...props }) => (
    <CollapsibleTrigger
        type='button'
        disabled={disabled}
        {...props}
        className={cn(
            'flex h-9 w-full min-w-0 items-center gap-2.5 px-3.5 text-start text-xs leading-normal font-semibold text-foreground transition-colors outline-none enabled:hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
            className,
        )}>
        {children}
        {disabled ? null : <ChevronDown aria-hidden='true' className='ms-auto size-3.5 shrink-0 text-muted-foreground' />}
    </CollapsibleTrigger>
)
