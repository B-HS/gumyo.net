'use client'

import { NodeSelection } from '@tiptap/pm/state'
import { useEditorState, type Editor } from '@tiptap/react'
import { Captions } from 'lucide-react'
import { useEffect, useRef, useState, type FC } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { createEventChannel } from '@features/rich-text/create-event-channel'
import type { RichTextImageAltLabels } from '@features/rich-text/rich-text-editor.type'
import { RichTextPopoverField } from '@features/rich-text/rich-text-popover-field'
import { RICH_TEXT_IMAGE_ALT_MAX_LENGTH, RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

export type RichTextImageAltPopoverProps = {
    editor: Editor
    labels: RichTextImageAltLabels
    openRequests: ReturnType<typeof createEventChannel<void>>
    isDisabled?: boolean
}

/**
 * Edits the description of the selected image. `{max}` in `labels.hint` becomes the length limit.
 */
export const RichTextImageAltPopover: FC<RichTextImageAltPopoverProps> = ({ editor, labels, openRequests, isDisabled = false }) => {
    const triggerRef = useRef<HTMLButtonElement>(null)
    const [isOpen, setIsOpen] = useState(false)
    const { alt, isImageSelected } = useEditorState({
        editor,
        selector: ({ editor: currentEditor }) => {
            const { selection } = currentEditor.state
            const imageAlt: unknown = currentEditor.getAttributes(RICH_TEXT_NODE_TYPE.IMAGE).alt

            return {
                alt: typeof imageAlt === 'string' ? imageAlt : '',
                isImageSelected: selection instanceof NodeSelection && selection.node.type.name === RICH_TEXT_NODE_TYPE.IMAGE,
            }
        },
    })

    const handleApply = (nextAlt: string) => {
        editor.chain().updateAttributes(RICH_TEXT_NODE_TYPE.IMAGE, { alt: nextAlt }).run()
        setIsOpen(false)
    }

    useEffect(
        () =>
            openRequests.subscribe(() => {
                triggerRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                setIsOpen(true)
            }),
        [openRequests],
    )

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <EditorToolbarButton ref={triggerRef} label={labels.trigger} disabled={isDisabled || !isImageSelected}>
                    <Captions aria-hidden='true' />
                </EditorToolbarButton>
            </PopoverTrigger>
            <PopoverContent align='start' aria-label={labels.trigger} className='w-80 max-w-[calc(100vw-2rem)]'>
                <RichTextPopoverField
                    maxLength={RICH_TEXT_IMAGE_ALT_MAX_LENGTH}
                    labels={{ ...labels, hint: formatLabel(labels.hint, { max: RICH_TEXT_IMAGE_ALT_MAX_LENGTH }) }}
                    initialValue={alt}
                    onCancel={() => setIsOpen(false)}
                    onApply={handleApply}
                />
            </PopoverContent>
        </Popover>
    )
}
