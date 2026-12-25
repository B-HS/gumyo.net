'use client'

import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { CopyButton } from '@shared/ui/copy-button'

export type IssuedSecretProps = {
    title: string
    description: string
    secret: string
    copyLabel: string
    copyMessages: { success: string; error: string }
    closeLabel: string
    onClose: () => void
}

/**
 * Shows a secret that cannot be read again. It stays after copying until `onClose`. The title and description are announced, the secret is not.
 */
export const IssuedSecret: FC<IssuedSecretProps> = ({ title, description, secret, copyLabel, copyMessages, closeLabel, onClose }) => {
    const titleId = useId()

    return (
        <section data-slot='issued-secret' aria-labelledby={titleId} className='flex min-w-0 flex-col gap-2.5 bg-card p-3.5'>
            <div role='alert' className='flex flex-col gap-1'>
                <p id={titleId} className='text-xs leading-4 font-semibold'>
                    {title}
                </p>
                <p className='text-2xs leading-relaxed text-muted-foreground'>{description}</p>
            </div>
            <code translate='no' className='block border border-border bg-muted/40 px-2.5 py-2 font-mono text-xs leading-4 break-all select-all'>
                {secret}
            </code>
            <div className='flex flex-col gap-2 sm:flex-row'>
                <CopyButton text={secret} label={copyLabel} messages={copyMessages} />
                <Button type='button' variant='ghost' size='sm' onClick={onClose}>
                    {closeLabel}
                </Button>
            </div>
        </section>
    )
}
