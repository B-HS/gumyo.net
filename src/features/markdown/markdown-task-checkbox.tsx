import type { ComponentProps, FC } from 'react'
import { Check } from 'lucide-react'
import type { Element } from 'hast'
import { cn } from '@sharpening/core/lib/cn'
import type { MarkdownLabels } from '@features/markdown/markdown.type'

export type MarkdownTaskCheckboxProps = ComponentProps<'input'> & { node?: Element; labels: Pick<MarkdownLabels, 'checked' | 'unchecked'> }

export const MarkdownTaskCheckbox: FC<MarkdownTaskCheckboxProps> = ({ checked, labels }) => (
    <>
        <span
            aria-hidden='true'
            className={cn(
                'absolute start-0 top-1 inline-flex size-4 items-center justify-center rounded-[var(--sp-radius-control)] border border-border',
                checked ? 'border-primary bg-primary text-primary-foreground' : 'bg-card',
            )}>
            {checked && <Check className='size-3' />}
        </span>
        <span className='sr-only'>{`${checked ? labels.checked : labels.unchecked}: `}</span>
    </>
)
