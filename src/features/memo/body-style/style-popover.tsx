'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, type LucideIcon, Palette, PilcrowLeft, PilcrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import {
    BODY_FONT_SIZES,
    BODY_FONTS,
    type BodyColor,
    BULLET_STYLES,
    NUMBER_STYLES,
    readBodyAlign,
    readBodyDirection,
    readBodyFont,
    readBodyFontSize,
    readListStyle,
} from '@entities/memo/body/body-style'
import { ColorRow } from '@features/memo/body-style/color-row'
import { keepMarkerColor } from '@features/memo/body-style/marker-color'
import {
    clearStyle,
    copyStyle,
    hasCopiedStyle,
    pasteStyle,
    readTextStyle,
    setAlign,
    setDirection,
    setLetterStyle,
    setListStyle,
    setMarker,
    setPaint,
} from '@features/memo/body-style/text-style'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type StylePopoverProps = {
    editor: Editor
    className?: string
    /** The bar above the keyboard of a phone keeps the focus in the text, so that the keyboard stays. */
    keepsFocus?: boolean
}

const NONE = 'none'
const DEFAULT_SIZE_LABEL = '14'
const ALIGNS = [
    { value: NONE, Icon: AlignLeft },
    { value: 'center', Icon: AlignCenter },
    { value: 'right', Icon: AlignRight },
    { value: 'justify', Icon: AlignJustify },
] as const satisfies readonly { value: string; Icon: LucideIcon }[]
const DIRECTIONS = [
    { value: 'ltr', Icon: PilcrowRight },
    { value: 'rtl', Icon: PilcrowLeft },
] as const satisfies readonly { value: string; Icon: LucideIcon }[]
/** The size of a memo without a choice stands between those that can be chosen. */
const SIZES = [
    ...BODY_FONT_SIZES.slice(0, 2).map((size) => ({ value: size, label: String(Number.parseInt(size, 10)) })),
    { value: NONE, label: DEFAULT_SIZE_LABEL },
    ...BODY_FONT_SIZES.slice(2).map((size) => ({ value: size, label: String(Number.parseInt(size, 10)) })),
]

/** Colors, fonts, sizes and the place of the letters, for what is chosen or typed next. */
export const StylePopover: FC<StylePopoverProps> = ({ editor, className, keepsFocus = false }) => {
    const [isOpen, setIsOpen] = useState(false)

    const t = useTranslations('memo')
    const { style, isEditable, isCode } = useEditorState({
        editor,
        selector: ({ editor: current }) => ({
            style: readTextStyle(current),
            isEditable: current.isEditable,
            isCode: current.isActive('codeBlock'),
        }),
    })
    const { ink, marker, font, size, align, direction, paint, list } = style
    const listStyles = list?.type === 'orderedList' ? NUMBER_STYLES : BULLET_STYLES

    const chooseMarker = (color: BodyColor | null) => {
        if (color !== null) keepMarkerColor(color)
        setMarker(editor, color)
    }

    const run = (action: (editor: Editor) => unknown) => {
        action(editor)
        setIsOpen(false)
    }

    const renderField = (label: string, control: ReactNode) => (
        <div className='flex flex-col gap-2'>
            <p aria-hidden='true' className='text-xs leading-4 font-medium'>
                {label}
            </p>
            {control}
        </div>
    )

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <EditorToolbarButton
                    label={t('style.open')}
                    isActive={ink !== null || font !== null || size !== null || paint !== null}
                    disabled={!isEditable || isCode}
                    className={className}>
                    <Palette aria-hidden='true' />
                </EditorToolbarButton>
            </PopoverTrigger>
            <PopoverContent
                align='start'
                aria-label={t('style.open')}
                className='flex max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-2rem)] flex-col'
                onOpenAutoFocus={(event) => {
                    if (keepsFocus) event.preventDefault()
                }}
                onCloseAutoFocus={(event) => {
                    event.preventDefault()
                    editor.commands.focus()
                }}>
                <ScrollFrame contentClassName='flex flex-col gap-4 p-3'>
                    <ColorRow
                        label={t('style.ink')}
                        noneLabel={t('style.default')}
                        value={ink}
                        onChange={(color) => setLetterStyle(editor, { color })}
                    />
                    <ColorRow label={t('format.highlight')} noneLabel={t('style.none')} value={marker} onChange={chooseMarker} />
                    <ColorRow label={t('style.paint')} noneLabel={t('style.none')} value={paint} onChange={(color) => setPaint(editor, color)} />
                    {renderField(
                        t('style.font'),
                        <SegmentedControl
                            aria-label={t('style.font')}
                            options={[
                                { value: NONE, label: t('style.default') },
                                ...BODY_FONTS.map((value) => ({
                                    value,
                                    label: <span className={`font-${value}`}>{t(`style.fonts.${value}`)}</span>,
                                })),
                            ]}
                            value={font ?? NONE}
                            onChange={(value) => setLetterStyle(editor, { fontFamily: readBodyFont(value) })}
                            isFullWidth
                        />,
                    )}
                    {renderField(
                        t('style.size'),
                        <SegmentedControl
                            aria-label={t('style.size')}
                            options={SIZES}
                            value={size ?? NONE}
                            onChange={(value) => setLetterStyle(editor, { fontSize: readBodyFontSize(value) })}
                            isFullWidth
                            itemClassName='font-mono text-2xs'
                        />,
                    )}
                    {renderField(
                        t('style.align'),
                        <SegmentedControl
                            aria-label={t('style.align')}
                            options={ALIGNS.map(({ value, Icon }) => ({
                                value,
                                label: <Icon aria-hidden='true' className='size-3.5' />,
                                ariaLabel: t(`style.aligns.${value}`),
                            }))}
                            value={align ?? NONE}
                            onChange={(value) => setAlign(editor, readBodyAlign(value))}
                            isFullWidth
                        />,
                    )}
                    {renderField(
                        t('style.direction'),
                        <SegmentedControl
                            aria-label={t('style.direction')}
                            options={[
                                { value: NONE, label: t('style.directions.none') },
                                ...DIRECTIONS.map(({ value, Icon }) => ({
                                    value,
                                    label: <Icon aria-hidden='true' className='size-3.5' />,
                                    ariaLabel: t(`style.directions.${value}`),
                                })),
                            ]}
                            value={direction ?? NONE}
                            onChange={(value) => setDirection(editor, readBodyDirection(value))}
                            isFullWidth
                        />,
                    )}
                    {list === null
                        ? null
                        : renderField(
                              t('style.list'),
                              <SegmentedControl
                                  aria-label={t('style.list')}
                                  options={[
                                      { value: NONE, label: t(list.type === 'orderedList' ? 'style.lists.number' : 'style.lists.square') },
                                      ...listStyles.map((value) => ({ value, label: t(`style.lists.${value}`) })),
                                  ]}
                                  value={list.style ?? NONE}
                                  onChange={(value) => setListStyle(editor, readListStyle(value))}
                                  isFullWidth
                              />,
                          )}
                </ScrollFrame>
                <div className='flex shrink-0 justify-between gap-1 border-t border-border bg-muted/35 p-2'>
                    <Button type='button' variant='ghost' size='sm' onClick={() => run(copyStyle)}>
                        {t('style.copy')}
                    </Button>
                    <Button type='button' variant='ghost' size='sm' disabled={!isOpen || !hasCopiedStyle()} onClick={() => run(pasteStyle)}>
                        {t('style.paste')}
                    </Button>
                    <Button type='button' variant='ghost' size='sm' onClick={() => run(clearStyle)}>
                        {t('style.clear')}
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    )
}
