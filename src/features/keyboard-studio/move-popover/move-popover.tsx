'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { Move } from 'lucide-react'
import { type FC, useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { InputGroup, InputGroupAddon } from '@sharpening/core/components/input-group'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { KEY_UNIT_MM } from '@entities/keyboard-studio/kle/geometry'
import { parseNumericInput } from '@shared/keyboard-studio/lib/kle-field'
import { BarButton } from '@shared/ui/bar-button'
import { FormField } from '@shared/ui/form-field'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { SwitchField } from '@shared/ui/switch-field'

export type MovePopoverProps = {
    isDisabled: boolean
    onMove: (deltaX: number, deltaY: number) => void
}

const NUMBER_ERROR = 'Enter a number'
const AXES = ['dx', 'dy'] as const

const distanceSchema = z.string().transform((text, context) => {
    const value = parseNumericInput(text)
    if (value !== null) return value
    context.addIssue({ code: 'custom', message: NUMBER_ERROR })
    return z.NEVER
})

const moveFormSchema = z.object({ dx: distanceSchema, dy: distanceSchema })

/** Moves the selection by an exact distance. `onMove` receives key units, also when the form is in millimeters. */
export const MovePopover: FC<MovePopoverProps> = ({ isDisabled, onMove }) => {
    const formId = useId()
    const [isOpen, setIsOpen] = useState(false)
    const [isMillimeters, setIsMillimeters] = useState(false)
    const { register, handleSubmit, clearErrors, formState } = useForm({
        resolver: zodResolver(moveFormSchema),
        defaultValues: { dx: '0', dy: '0' },
    })

    const titleId = `${formId}-title`

    const handleOpenChange = (nextOpen: boolean) => {
        if (nextOpen) clearErrors()
        setIsOpen(nextOpen)
    }

    const handleMove = ({ dx, dy }: z.output<typeof moveFormSchema>) => {
        const unitsPerValue = isMillimeters ? 1 / KEY_UNIT_MM : 1
        onMove(dx * unitsPerValue, dy * unitsPerValue)
        setIsOpen(false)
    }

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <BarButton label='Move' icon={<Move />} line='end' isCollapsible disabled={isDisabled} />
            </PopoverTrigger>
            <PopoverContent align='start' aria-labelledby={titleId} className='w-64'>
                <form data-slot='move-form' noValidate onSubmit={handleSubmit(handleMove)}>
                    <div className='flex flex-col gap-3 p-3'>
                        <p id={titleId} className='font-semibold'>
                            Move selection
                        </p>
                        <div className='grid grid-cols-2 gap-2'>
                            {AXES.map((axis) => {
                                const fieldId = `${formId}-${axis}`
                                const error = formState.errors[axis]?.message
                                return (
                                    <FormField key={axis} label={axis} htmlFor={fieldId} error={error}>
                                        <InputGroup>
                                            <Input
                                                id={fieldId}
                                                inputMode='decimal'
                                                autoComplete='off'
                                                aria-invalid={error !== undefined}
                                                aria-describedby={error ? `${fieldId}-error` : undefined}
                                                onKeyDown={preventComposingEnter}
                                                className='font-mono tabular-nums'
                                                {...register(axis)}
                                            />
                                            <InputGroupAddon>{isMillimeters ? 'mm' : 'u'}</InputGroupAddon>
                                        </InputGroup>
                                    </FormField>
                                )
                            })}
                        </div>
                        <SwitchField
                            id={`${formId}-millimeters`}
                            label='Values in millimeters'
                            checked={isMillimeters}
                            onCheckedChange={setIsMillimeters}
                        />
                    </div>
                    <div className='flex justify-end border-t border-border bg-muted/35 p-3'>
                        <Button type='submit' size='sm'>
                            Apply
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    )
}
