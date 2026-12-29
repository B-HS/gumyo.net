import type { ComponentProps, FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { cn } from '@sharpening/core/lib/cn'

type RowCheckboxProps = { label: string; checked: ComponentProps<typeof Checkbox>['checked']; isDisabled: boolean; onToggle: () => void }

/** Chooses a whole row. With a mouse it only shows on the row under the pointer, or when it is on. */
export const RowCheckbox: FC<RowCheckboxProps> = ({ label, checked, isDisabled, onToggle }) => (
    <label className='flex size-full h-full items-center justify-center'>
        <Checkbox
            aria-label={label}
            checked={checked}
            disabled={isDisabled}
            onCheckedChange={onToggle}
            className={cn(
                checked === false && 'pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:focus-visible:opacity-100',
                isDisabled && 'opacity-0!',
            )}
        />
    </label>
)
