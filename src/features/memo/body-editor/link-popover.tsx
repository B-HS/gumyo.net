'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { ExternalLink, Link2, Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { RichTextPopoverField } from '@features/rich-text/rich-text-popover-field'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'
import { isBodyLink, toBodyLink } from '@features/memo/body-schema/body-link'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

type LinkPopoverProps = { editor: Editor; isOpen: boolean; onOpenChange: (isOpen: boolean) => void; className?: string }

const LINK = 'link'
const LINK_SHORTCUT = { shortcutKey: 'K' }

/** Makes, changes, opens or removes the link of the cursor. Without a selection the address becomes the text. */
export const LinkPopover: FC<LinkPopoverProps> = ({ editor, isOpen, onOpenChange, className }) => {
    const isAppliedRef = useRef(false)

    const t = useTranslations('memo')
    const { href, isEmpty, canLink } = useEditorState({
        editor,
        selector: ({ editor: { state, isActive, getAttributes, isEditable } }) => {
            const address: unknown = editor.isActive(LINK) ? getAttributes.call(editor, LINK).href : null
            return {
                href: typeof address === 'string' ? address : null,
                isEmpty: state.selection.empty,
                canLink: isEditable && !isActive.call(editor, 'codeBlock'),
            }
        },
    })

    const finish = (apply: () => void) => {
        isAppliedRef.current = true
        onOpenChange(false)
        apply()
    }

    const handleApply = (text: string) => {
        const nextHref = toBodyLink(text, window.location.origin)
        if (nextHref === null) return
        finish(() => {
            const chain = editor.chain().focus()
            if (isEmpty && href === null) chain.insertContent({ type: 'text', text, marks: [{ type: LINK, attrs: { href: nextHref } }] }).run()
            else chain.extendMarkRange(LINK).setLink({ href: nextHref }).run()
        })
    }

    const handleOpenChange = (nextIsOpen: boolean) => {
        if (nextIsOpen) isAppliedRef.current = false
        onOpenChange(nextIsOpen)
    }

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <EditorToolbarButton
                    label={t('link')}
                    line='start'
                    isWide
                    shortcut={LINK_SHORTCUT}
                    isActive={href !== null}
                    disabled={!canLink}
                    className={className}>
                    <Link2 aria-hidden='true' />
                </EditorToolbarButton>
            </PopoverTrigger>
            <PopoverContent
                align='end'
                aria-label={t('link')}
                className='w-80 max-w-[calc(100vw-2rem)]'
                onCloseAutoFocus={(event) => {
                    event.preventDefault()
                    if (!isAppliedRef.current) editor.commands.focus()
                }}>
                <RichTextPopoverField
                    inputMode='url'
                    placeholder='https://'
                    labels={{ field: t('linkAddress'), hint: t('linkHint'), cancel: t('cancel'), apply: t('linkApply') }}
                    initialValue={href ?? ''}
                    getError={(text) => (toBodyLink(text, window.location.origin) === null ? t('linkInvalid') : undefined)}
                    onCancel={() => onOpenChange(false)}
                    onApply={handleApply}
                />
                {href === null ? null : (
                    <div className='flex justify-between gap-2 border-t border-border p-3'>
                        <Button type='button' variant='ghost' size='sm' disabled={!isBodyLink(href)} onClick={() => openBodyLink(href)}>
                            <ExternalLink aria-hidden='true' />
                            {t('linkOpen')}
                        </Button>
                        <Button
                            type='button'
                            variant='ghost'
                            size='sm'
                            onClick={() => finish(() => void editor.chain().focus().extendMarkRange(LINK).unsetLink().run())}>
                            <Unlink aria-hidden='true' />
                            {t('linkRemove')}
                        </Button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    )
}
