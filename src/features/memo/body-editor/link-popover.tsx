'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { ExternalLink, Link2, Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'
import { isBodyLink, toBodyLink } from '@features/memo/body-schema/body-link'
import { UrlPopover } from '@features/rich-text/url-popover'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

type LinkPopoverProps = { editor: Editor; isOpen: boolean; onOpenChange: (isOpen: boolean) => void; className?: string }

const LINK = 'link'
const LINK_SHORTCUT = { shortcutKey: 'K' }

/** Makes, changes, opens or removes the link of the cursor. Without a selection the address becomes the text. */
export const LinkPopover: FC<LinkPopoverProps> = ({ editor, isOpen, onOpenChange, className }) => {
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

    const handleApply = (text: string) => {
        const nextHref = toBodyLink(text, window.location.origin)
        if (nextHref === null) return
        const chain = editor.chain().focus()
        if (isEmpty && href === null) chain.insertContent({ type: 'text', text, marks: [{ type: LINK, attrs: { href: nextHref } }] }).run()
        else chain.extendMarkRange(LINK).setLink({ href: nextHref }).run()
    }

    const handleRemove = () => {
        onOpenChange(false)
        editor.chain().focus().extendMarkRange(LINK).unsetLink().run()
    }

    return (
        <UrlPopover
            title={t('link')}
            trigger={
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
            }
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            align='end'
            placeholder='https://'
            labels={{ field: t('linkAddress'), hint: t('linkHint'), cancel: t('cancel'), apply: t('linkApply') }}
            initialValue={href ?? ''}
            getError={(text) => (toBodyLink(text, window.location.origin) === null ? t('linkInvalid') : undefined)}
            onLeave={() => editor.commands.focus()}
            onApply={handleApply}
            footer={
                href === null ? null : (
                    <div className='flex justify-between gap-2 border-t border-border p-3'>
                        <Button type='button' variant='ghost' size='sm' disabled={!isBodyLink(href)} onClick={() => openBodyLink(href)}>
                            <ExternalLink aria-hidden='true' />
                            {t('linkOpen')}
                        </Button>
                        <Button type='button' variant='ghost' size='sm' onClick={handleRemove}>
                            <Unlink aria-hidden='true' />
                            {t('linkRemove')}
                        </Button>
                    </div>
                )
            }
        />
    )
}
