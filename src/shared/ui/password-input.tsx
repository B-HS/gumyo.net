'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { InputGroup, InputGroupAddon } from '@sharpening/core/components/input-group'
import { cn } from '@sharpening/core/lib/cn'

export type PasswordInputProps = Omit<ComponentProps<typeof Input>, 'type'> & { showLabel: string; hideLabel: string }

export const PasswordInput: FC<PasswordInputProps> = ({ showLabel, hideLabel, disabled, className, ...props }) => {
    const [isVisible, setIsVisible] = useState(false)

    return (
        <InputGroup
            data-slot='password-input'
            className={cn(
                'has-[button:focus-visible]:border-input has-[[aria-invalid=true]]:has-[button:focus-visible]:border-destructive',
                className,
            )}>
            <Input {...props} type={isVisible ? 'text' : 'password'} disabled={disabled} />
            <InputGroupAddon className='bg-transparent p-0'>
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-icon'
                    aria-label={isVisible ? hideLabel : showLabel}
                    disabled={disabled}
                    onClick={() => setIsVisible(!isVisible)}
                    className='text-muted-foreground hover:text-foreground'>
                    {isVisible ? <EyeOff aria-hidden='true' /> : <Eye aria-hidden='true' />}
                </Button>
            </InputGroupAddon>
        </InputGroup>
    )
}
