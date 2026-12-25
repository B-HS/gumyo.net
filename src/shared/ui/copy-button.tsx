'use client'

import { Copy } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { copyText } from '@shared/lib/copy-text'

export type CopyButtonProps = Pick<ComponentProps<typeof Button>, 'size' | 'className' | 'disabled' | 'aria-label'> & {
    text: string
    label: string
    messages: { success: string; error: string }
}

/**
 * Copies `text` and reports the result as a toast.
 */
export const CopyButton: FC<CopyButtonProps> = ({ text, label, messages, size = 'sm', ...props }) => {
    const handleCopy = () => copyText(text, messages)

    return (
        <Button data-slot='copy-button' type='button' variant='outline' size={size} onClick={handleCopy} {...props}>
            <Copy aria-hidden='true' />
            {label}
        </Button>
    )
}
