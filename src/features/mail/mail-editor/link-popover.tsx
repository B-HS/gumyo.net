'use client'

import { useEditorState, type Editor } from '@tiptap/react'
import { Link } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, type FC, type SubmitEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { EditorToolbarButton } from '@features/mail/mail-editor/editor-toolbar-button'

export type LinkPopoverProps = {
    editor: Editor
}

export const LinkPopover: FC<LinkPopoverProps> = ({ editor }) => {
    const [isOpen, setIsOpen] = useState(false)
    const [url, setUrl] = useState('')
    const t = useTranslations('mail.editor')

    const isActive = useEditorState({ editor, selector: ({ editor: current }) => current.isActive('link') })

    const handleOpenChange = (nextOpen: boolean) => {
        if (nextOpen) setUrl(editor.getAttributes('link').href ?? '')
        setIsOpen(nextOpen)
    }

    const handleRemove = () => {
        editor.chain().focus().extendMarkRange('link').unsetLink().run()
        setIsOpen(false)
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        event.stopPropagation()
        const href = url.trim()
        if (!href) {
            handleRemove()
            return
        }
        editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
        setIsOpen(false)
    }

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <EditorToolbarButton label={t('link')} isActive={isActive}>
                    <Link aria-hidden='true' />
                </EditorToolbarButton>
            </PopoverTrigger>
            <PopoverContent className='w-72' align='start'>
                <form onSubmit={handleSubmit}>
                    <div className='p-3'>
                        <Input
                            aria-label={t('linkUrl')}
                            placeholder={t('linkUrl')}
                            value={url}
                            onChange={(event) => setUrl(event.target.value)}
                            className='font-mono'
                            autoFocus
                        />
                    </div>
                    <div className='flex justify-end gap-2 border-t border-border p-2'>
                        {isActive && (
                            <Button type='button' variant='ghost' size='sm' onClick={handleRemove}>
                                {t('linkRemove')}
                            </Button>
                        )}
                        <Button type='submit' size='sm'>
                            {t('linkInsert')}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    )
}
