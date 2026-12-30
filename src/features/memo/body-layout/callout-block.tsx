'use client'

import { type NodeViewProps, NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { Lightbulb } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { createBlockAttributes, readBodyColor } from '@entities/memo/body/body-style'
import { unwrapAt } from '@features/memo/body-layout/wrap-block'
import { ColorRow } from '@features/memo/body-style/color-row'
import { RichTextPopoverField } from '@features/rich-text/rich-text-popover-field'

const ICON_CLASS = 'memo-callout-icon'
const ICON_MAX_LENGTH = 16

/** The first thing that a reader sees as one letter, however many code points an emoji has. */
const readFirstLetter = (text: string) => [...new Intl.Segmenter().segment(text.trim())][0]?.segment ?? null

/** Text that stands out in a box with an icon. */
export const CalloutBlock: FC<NodeViewProps> = ({ node, editor, getPos, updateAttributes }) => {
    const [isOpen, setIsOpen] = useState(false)

    const t = useTranslations('memo')
    const { attrs } = node
    const icon = typeof attrs.icon === 'string' && attrs.icon !== '' ? attrs.icon : <Lightbulb aria-hidden='true' />

    const unwrap = () => {
        const pos = getPos()
        if (pos === undefined) return
        editor.view.dispatch(unwrapAt(editor.state.tr, pos))
        editor.view.focus()
    }

    return (
        <NodeViewWrapper data-body-node='callout' data-block-id={attrs.id} {...createBlockAttributes(attrs)}>
            {editor.isEditable ? (
                <Popover open={isOpen} onOpenChange={setIsOpen}>
                    <PopoverTrigger asChild>
                        <button type='button' contentEditable={false} aria-label={t('layout.calloutIcon')} className={ICON_CLASS}>
                            {icon}
                        </button>
                    </PopoverTrigger>
                    <PopoverContent align='start' aria-label={t('layout.calloutIcon')} className='w-80 max-w-[calc(100vw-2rem)]'>
                        <div className='border-b border-border p-3'>
                            <ColorRow
                                label={t('style.paint')}
                                noneLabel={t('style.none')}
                                value={readBodyColor(attrs.background)}
                                onChange={(background) => updateAttributes({ background })}
                            />
                        </div>
                        <RichTextPopoverField
                            labels={{ field: t('layout.calloutLetter'), hint: t('layout.calloutHint'), cancel: t('cancel'), apply: t('linkApply') }}
                            maxLength={ICON_MAX_LENGTH}
                            initialValue={typeof attrs.icon === 'string' ? attrs.icon : ''}
                            onCancel={() => setIsOpen(false)}
                            onApply={(text) => {
                                updateAttributes({ icon: readFirstLetter(text) })
                                setIsOpen(false)
                            }}
                        />
                        <div className='border-t border-border p-2'>
                            <Button type='button' variant='ghost' size='sm' onClick={unwrap}>
                                {t('layout.calloutUnwrap')}
                            </Button>
                        </div>
                    </PopoverContent>
                </Popover>
            ) : (
                <span aria-hidden='true' contentEditable={false} className={ICON_CLASS}>
                    {icon}
                </span>
            )}
            <NodeViewContent />
        </NodeViewWrapper>
    )
}
