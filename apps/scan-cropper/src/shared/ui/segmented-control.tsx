import { ToggleGroup, ToggleGroupItem } from '@sharpening/core/components/toggle-group'
import { cn } from '@shared/lib/utils'

type SegmentedControlProps<T extends string> = {
    options: readonly { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
    ariaLabel: string
    disabled?: boolean
    className?: string
}

export const SegmentedControl = <T extends string>({
    options,
    value,
    onChange,
    ariaLabel,
    disabled = false,
    className,
}: SegmentedControlProps<T>) => {
    const handleValueChange = (nextValue: string) => {
        const selected = options.find((option) => option.value === nextValue)
        if (selected) onChange(selected.value)
    }

    return (
        <ToggleGroup
            type='single'
            size='sm'
            value={value}
            onValueChange={handleValueChange}
            aria-label={ariaLabel}
            disabled={disabled}
            className={cn('flex w-full bg-transparent', className)}>
            {options.map((option) => (
                <ToggleGroupItem key={option.value} value={option.value} className='min-w-0 flex-1 border-e-0 px-2 whitespace-nowrap'>
                    {option.label}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    )
}
