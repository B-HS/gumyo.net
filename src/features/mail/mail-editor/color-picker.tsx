'use client'

import { useEditorState, type Editor } from '@tiptap/react'
import { Palette } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { EditorToolbarButton } from '@features/mail/mail-editor/editor-toolbar-button'

const EMAIL_SAFE_COLORS = [
    { value: '#000000', labelKey: 'black' },
    { value: '#434343', labelKey: 'charcoal' },
    { value: '#666666', labelKey: 'gray' },
    { value: '#999999', labelKey: 'lightGray' },
    { value: '#cccccc', labelKey: 'silver' },
    { value: '#ef4444', labelKey: 'red' },
    { value: '#f97316', labelKey: 'orange' },
    { value: '#eab308', labelKey: 'yellow' },
    { value: '#22c55e', labelKey: 'green' },
    { value: '#06b6d4', labelKey: 'cyan' },
    { value: '#3b82f6', labelKey: 'blue' },
    { value: '#6366f1', labelKey: 'indigo' },
    { value: '#a855f7', labelKey: 'purple' },
    { value: '#ec4899', labelKey: 'pink' },
    { value: '#8b5cf6', labelKey: 'violet' },
] as const

export type ColorPickerProps = {
    editor: Editor
}

export const ColorPicker: FC<ColorPickerProps> = ({ editor }) => {
    const [isOpen, setIsOpen] = useState(false)
    const t = useTranslations('mail.editor')

    const currentColor = useEditorState({
        editor,
        selector: ({ editor: current }): string | undefined => current.getAttributes('textStyle').color,
    })

    const handleColor = (color: string) => {
        editor.chain().focus().setColor(color).run()
        setIsOpen(false)
    }

    const handleReset = () => {
        editor.chain().focus().unsetColor().run()
        setIsOpen(false)
    }

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <EditorToolbarButton label={t('textColor')}>
                    <Palette aria-hidden='true' />
                    <span
                        aria-hidden='true'
                        className='absolute inset-x-0 bottom-1 mx-auto h-0.5 w-3'
                        style={{ backgroundColor: currentColor ?? 'currentColor' }}
                    />
                </EditorToolbarButton>
            </PopoverTrigger>
            <PopoverContent className='w-auto' align='start'>
                <div className='grid grid-cols-5 gap-1 p-2'>
                    {EMAIL_SAFE_COLORS.map(({ value, labelKey }) => (
                        <button
                            key={value}
                            type='button'
                            aria-label={t(`colors.${labelKey}`)}
                            title={t(`colors.${labelKey}`)}
                            className='size-6 rounded-[var(--sp-radius-control)] border border-border outline-none outline-offset-1 hover:outline-1 hover:outline-solid hover:outline-ring focus-visible:border-ring pointer-coarse:size-11'
                            style={{ backgroundColor: value }}
                            onClick={() => handleColor(value)}
                        />
                    ))}
                </div>
                <div className='flex h-8 border-t border-border'>
                    <Button type='button' variant='ghost' size='bar-sm' className='w-full' onClick={handleReset}>
                        {t('resetColor')}
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    )
}
