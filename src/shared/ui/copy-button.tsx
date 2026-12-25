'use client'

import { Copy } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { copyText } from '@shared/lib/copy-text'

export type CopyButtonProps = Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className' | 'disabled' | 'aria-label'> & {
    text: string
    label: string
    messages: { success: string; error: string }
    onCopied?: () => void
}

/**
 * Copies `text` and reports the result as a toast. `onCopied` runs only after a successful copy.
 */
export const CopyButton: FC<CopyButtonProps> = ({ text, label, messages, variant = 'outline', size = 'sm', onCopied, ...props }) => {
    const handleCopy = async () => {
        if (await copyText(text, messages)) onCopied?.()
    }

    return (
        <Button data-slot='copy-button' type='button' variant={variant} size={size} onClick={handleCopy} {...props}>
            <Copy aria-hidden='true' />
            {label}
        </Button>
    )
}
