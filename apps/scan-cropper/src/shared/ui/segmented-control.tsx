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
}: SegmentedControlProps<T>) => (
    <div role='group' aria-label={ariaLabel} className={cn('flex w-full overflow-hidden rounded-[2px] border border-border', className)}>
        {options.map((option) => (
            <button
                key={option.value}
                type='button'
                aria-pressed={option.value === value}
                disabled={disabled}
                onClick={() => onChange(option.value)}
                className={cn(
                    'h-7 min-w-0 flex-1 px-2 text-[10px] font-medium whitespace-nowrap transition-colors disabled:opacity-40',
                    option.value === value ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}>
                {option.label}
            </button>
        ))}
    </div>
)
