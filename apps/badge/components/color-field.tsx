import type { FC } from 'hono/jsx'
import { Field } from '@components/field'

const SWATCHES = ['#000000', '#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#6b7280', '#1f2937']

type ColorFieldProps = { id: string; label: string; defaultValue: string }

export const ColorField: FC<ColorFieldProps> = ({ id, label, defaultValue }) => (
    <Field label={label} htmlFor={`${id}-trigger`}>
        <div class='relative'>
            <button
                type='button'
                id={`${id}-trigger`}
                aria-haspopup='dialog'
                aria-expanded='false'
                aria-controls={`${id}-popover`}
                class='flex h-8 w-full items-center gap-2 rounded-sm border border-input px-2.5 outline-none hover:bg-muted/60 focus-visible:border-ring'>
                <span id={`${id}-preview`} class='size-4 shrink-0 rounded-xs border border-border' style={`background-color: ${defaultValue}`}></span>
                <span id={`${id}-value`} class='font-mono text-xs tabular-nums'>
                    {defaultValue}
                </span>
            </button>
            <input type='color' id={`${id}-native`} value={defaultValue} class='sr-only' tabindex={-1} aria-hidden='true' />
            <div
                id={`${id}-popover`}
                role='dialog'
                aria-label={label}
                class={`absolute top-full z-50 mt-1 hidden w-56 border border-border bg-popover text-popover-foreground shadow-lg ${id === 'color' ? 'start-0' : 'end-0'}`}>
                <div class='grid grid-cols-6 gap-px border-b border-border bg-border'>
                    {SWATCHES.map((color) => (
                        <button
                            type='button'
                            data-color={color}
                            aria-label={color}
                            class={`${id}-swatch h-9 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset`}
                            style={`background-color: ${color}`}></button>
                    ))}
                </div>
                <div class='flex gap-2 p-2'>
                    <button
                        type='button'
                        id={`${id}-eyedropper`}
                        class='sp-btn'
                        data-variant='outline'
                        data-size='icon'
                        aria-label='Pick from screen'
                        title='Pick from screen'>
                        <svg
                            width='14'
                            height='14'
                            viewBox='0 0 24 24'
                            fill='none'
                            stroke='currentColor'
                            stroke-width='1.75'
                            stroke-linecap='round'
                            stroke-linejoin='round'
                            aria-hidden='true'>
                            <path d='m2 22 1-1h3l9-9' />
                            <path d='M3 21v-3l9-9' />
                            <path d='m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z' />
                        </svg>
                    </button>
                    <input
                        type='text'
                        id={`${id}-input`}
                        value={defaultValue}
                        aria-label={`${label} hex`}
                        class='sp-input font-mono'
                        placeholder='#000000'
                    />
                </div>
            </div>
        </div>
    </Field>
)
