import type { FC } from 'hono/jsx'

const OUTPUT_FORMATS = [
    { value: 'url', label: 'API URL' },
    { value: 'markdown', label: 'Markdown' },
    { value: 'html', label: 'HTML' },
] as const

export const OutputBar: FC = () => (
    <section class='border-t border-border bg-card'>
        <div role='radiogroup' aria-label='Output format' class='flex h-sub-bar border-b border-border'>
            {OUTPUT_FORMATS.map(({ value, label }) => (
                <label class='flex cursor-pointer items-center border-e border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 has-checked:text-foreground has-checked:shadow-[inset_0_-1px_0_0_var(--sp-foreground)] has-focus-visible:ring-1 has-focus-visible:ring-ring has-focus-visible:ring-inset'>
                    <input type='radio' name='output' value={value} checked={value === 'url'} class='sr-only' />
                    {label}
                </label>
            ))}
        </div>
        <div class='flex h-sub-bar items-stretch'>
            <output id='output-code' class='flex min-w-0 flex-1 items-center overflow-x-auto px-3 font-mono text-xs whitespace-nowrap'></output>
            <button type='button' id='copy-button' class='sp-btn border-s border-border' data-variant='ghost' data-size='bar'>
                <span id='copy-feedback' aria-live='polite'>
                    Copy
                </span>
            </button>
        </div>
    </section>
)
