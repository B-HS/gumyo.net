'use client'

import { Copy, Eye, EyeOff } from 'lucide-react'
import { useState, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { InputGroup, InputGroupAddon } from '@sharpening/core/components/input-group'
import { cn } from '@sharpening/core/lib/cn'
import { createCopyMessages } from '@shared/gumyo/lib/create-copy-messages'
import { copyText } from '@shared/lib/copy-text'

export type CopyFieldProps = { id?: string; label: string; value: string; className?: string }

const MASKED_VALUE = '•'.repeat(24)
const BUTTON_CLASS = 'text-muted-foreground hover:text-foreground'

/**
 * Hidden value that can be copied without being shown. A new `value` is hidden again.
 */
export const CopyField: FC<CopyFieldProps> = ({ id, label, value, className }) => {
    const [shownValue, setShownValue] = useState<string | null>(null)

    const isShown = shownValue === value

    const handleCopy = () => copyText(value, createCopyMessages(label))

    return (
        <InputGroup data-slot='copy-field' className={className}>
            <Input id={id} readOnly translate='no' aria-label={label} value={isShown ? value : MASKED_VALUE} className='font-mono' />
            <InputGroupAddon className='gap-0 bg-transparent p-0'>
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-icon'
                    aria-label={isShown ? `${label} 숨기기` : `${label} 보기`}
                    className={BUTTON_CLASS}
                    onClick={() => setShownValue(isShown ? null : value)}>
                    {isShown ? <EyeOff aria-hidden='true' /> : <Eye aria-hidden='true' />}
                </Button>
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-icon'
                    aria-label={`${label} 복사`}
                    className={cn('border-s border-border', BUTTON_CLASS)}
                    onClick={handleCopy}>
                    <Copy aria-hidden='true' />
                </Button>
            </InputGroupAddon>
        </InputGroup>
    )
}
