import type { FC } from 'hono/jsx'
import { ICON_OPTIONS } from '@utils/icon-options'

const CELL_CLASS =
    'relative grid h-18 cursor-pointer place-items-center content-center gap-2 border-e border-b border-border text-2xs text-muted-foreground transition-colors hover:bg-muted/60 has-checked:bg-muted has-checked:text-foreground has-checked:ring-1 has-checked:ring-foreground has-checked:ring-inset has-focus-visible:ring-1 has-focus-visible:ring-ring has-focus-visible:ring-inset'

export const IconLibrary: FC = () => (
    <section class='overflow-hidden border-t border-border bg-card'>
        <h2 class='sp-panel-header text-xs font-semibold'>
            Icon library
            <span class='text-2xs font-normal text-muted-foreground'>
                <span class='tabular-nums'>{ICON_OPTIONS.length}</span> built in
            </span>
        </h2>
        <div id='icon' role='radiogroup' aria-label='Icon' class='-me-px -mb-px grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))]'>
            <label class={CELL_CLASS}>
                <input type='radio' name='icon' value='' checked class='sr-only' />
                <span class='size-5 rounded-sm border border-dashed border-muted-foreground'></span>
                None
            </label>
            {ICON_OPTIONS.map(({ value, label }) => (
                <label class={CELL_CLASS}>
                    <input type='radio' name='icon' value={value} class='sr-only' />
                    <img src={`/static/icon/${value}.svg`} alt='' width='20' height='20' class='size-5 rounded-sm bg-white p-0.5' />
                    {label}
                </label>
            ))}
        </div>
    </section>
)
