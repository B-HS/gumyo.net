import { type FC, type PropsWithChildren, useId } from 'react'

export type AiSubsectionProps = PropsWithChildren<{ title: string; hint?: string }>

/** Named part of an AI panel. */
export const AiSubsection: FC<AiSubsectionProps> = ({ title, hint, children }) => {
    const titleId = useId()

    return (
        <section data-slot='ai-subsection' aria-labelledby={titleId} className='flex min-w-0 flex-col gap-2'>
            <h3 id={titleId} className='text-xs leading-4 font-semibold'>
                {title}
            </h3>
            {hint ? <p className='text-2xs leading-4 break-keep text-muted-foreground'>{hint}</p> : null}
            {children}
        </section>
    )
}
