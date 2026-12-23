import type { FC, PropsWithChildren } from 'hono/jsx'

type FieldProps = PropsWithChildren<{ label: string; htmlFor: string; hint?: string; isWide?: boolean }>

export const Field: FC<FieldProps> = ({ label, htmlFor, hint, isWide, children }) => (
    <div class={isWide ? 'sp-field col-span-2 min-w-0' : 'sp-field min-w-0'}>
        <label for={htmlFor} class='text-2xs text-muted-foreground'>
            {label}
        </label>
        {children}
        {hint && <p class='sp-field-hint'>{hint}</p>}
    </div>
)
