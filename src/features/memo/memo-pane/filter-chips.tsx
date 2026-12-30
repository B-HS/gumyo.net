import { badgeVariants } from '@sharpening/core/components/badge'

type FilterChipsProps<Value> = {
    label: string
    options: readonly { value: Value; label: string }[]
    value: Value
    onChange: (value: Value) => void
}

/** The kinds that a list can be narrowed to, one at a time, in a row above it. */
export const FilterChips = <Value extends string | null>({ label, options, value, onChange }: FilterChipsProps<Value>) => (
    <ul aria-label={label} className='flex shrink-0 flex-wrap gap-1.5 border-b border-border bg-muted/20 px-3.5 py-2'>
        {options.map((option) => (
            <li key={option.value ?? ''} className='flex'>
                <button
                    type='button'
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={badgeVariants({ variant: option.value === value ? 'default' : 'outline' })}>
                    {option.label}
                </button>
            </li>
        ))}
    </ul>
)
