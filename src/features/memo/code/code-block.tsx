'use client'

import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { Captions, Copy, WrapText } from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { CODE_LANGUAGES, GRAPH, MERMAID, readCodeLanguage } from '@entities/memo/body/code-language'
import { CaptionField } from '@features/memo/attachment/caption-field'
import { copyText } from '@shared/lib/copy-text'
import { OptionSelect } from '@shared/ui/option-select'
import { SCROLLBAR_SPACE_CLASS } from '@shared/ui/scrollbar-space.constant'
import { Scrollbar } from '@shared/ui/scrollbar.client'

const DiagramView = dynamic(() => import('@features/memo/code/diagram-view').then((module) => module.DiagramView))

const GraphView = dynamic(() => import('@features/memo/graph/graph-view').then((module) => module.GraphView))

const PLAIN = 'plain'
const BUTTON_CLASS = 'size-7 rounded-none text-muted-foreground aria-pressed:text-foreground'

/** A code with its language, and the picture of one that describes a diagram. */
export const CodeBlock: FC<NodeViewProps> = ({ node: { attrs, textContent }, editor, updateAttributes }) => {
    const codeRef = useRef<HTMLPreElement>(null)
    const [isCaptionOpen, setIsCaptionOpen] = useState(false)
    const [isCodeHidden, setIsCodeHidden] = useState(!editor.isEditable)

    const t = useTranslations('memo')
    const language = readCodeLanguage(attrs.language)
    const written = typeof attrs.language === 'string' ? attrs.language : ''
    const isDiagram = language === MERMAID || language === GRAPH
    const isWrapped = attrs.isWrapped === true
    const caption = typeof attrs.caption === 'string' ? attrs.caption : ''
    const isEditable = editor.isEditable
    const languageName = CODE_LANGUAGES.find(({ id }) => id === language)?.label ?? (written === '' ? t('code.plain') : written)

    return (
        <NodeViewWrapper data-block-id={attrs.id} data-body-node='code' className='group/code'>
            <div contentEditable={false} className='flex h-7 items-stretch justify-between border-b border-border print:hidden'>
                {isEditable ? (
                    <OptionSelect
                        variant='bar'
                        aria-label={t('code.language')}
                        options={[{ value: PLAIN, label: t('code.plain') }, ...CODE_LANGUAGES.map(({ id, label }) => ({ value: id, label }))]}
                        value={language ?? (written === '' ? PLAIN : '')}
                        placeholder={language === null && written !== '' ? written : undefined}
                        onValueChange={(value) => updateAttributes({ language: value === PLAIN ? null : value })}
                        className='max-w-44 min-w-28'
                    />
                ) : (
                    <p className='flex items-center px-3 text-2xs text-muted-foreground'>{languageName}</p>
                )}
                <div className='flex items-stretch'>
                    {isDiagram ? (
                        <Button
                            type='button'
                            variant='ghost'
                            size='sm'
                            aria-pressed={!isCodeHidden}
                            className='h-7 rounded-none px-2.5 text-2xs text-muted-foreground'
                            onClick={() => setIsCodeHidden(!isCodeHidden)}>
                            {t(isCodeHidden ? 'code.show' : 'code.hide')}
                        </Button>
                    ) : null}
                    {isEditable ? (
                        <>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-sm'
                                aria-label={t('code.wrap')}
                                aria-pressed={isWrapped}
                                className={BUTTON_CLASS}
                                onClick={() => updateAttributes({ isWrapped: isWrapped ? null : true })}>
                                <WrapText aria-hidden='true' />
                            </Button>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-sm'
                                aria-label={t('fileCaptionWrite')}
                                className={BUTTON_CLASS}
                                onClick={() => setIsCaptionOpen(true)}>
                                <Captions aria-hidden='true' />
                            </Button>
                        </>
                    ) : null}
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        aria-label={t('code.copy')}
                        className={BUTTON_CLASS}
                        onClick={() => void copyText(textContent, { success: t('code.copied'), error: t('blockLink.failed') })}>
                        <Copy aria-hidden='true' />
                    </Button>
                </div>
            </div>
            <div className={cn('relative', SCROLLBAR_SPACE_CLASS, isDiagram && isCodeHidden && 'hidden')}>
                <pre ref={codeRef} className={cn(isWrapped && 'is-wrapped')}>
                    <NodeViewContent<'code'> as='code' style={{ whiteSpace: 'inherit' }} />
                </pre>
                <div contentEditable={false}>
                    <Scrollbar targetRef={codeRef} orientation='horizontal' />
                </div>
            </div>
            {isDiagram ? (
                <div contentEditable={false} className={cn(!isCodeHidden && 'border-t border-border')}>
                    {language === GRAPH ? <GraphView code={textContent} /> : <DiagramView code={textContent} />}
                </div>
            ) : null}
            {caption === '' && !isCaptionOpen ? null : (
                <figure contentEditable={false} className='border-t border-border px-3 py-1.5'>
                    <CaptionField
                        caption={caption}
                        isEditable={isEditable}
                        isOpen={isCaptionOpen}
                        onOpen={() => setIsCaptionOpen(true)}
                        onChange={(next) => {
                            setIsCaptionOpen(false)
                            if (next !== caption) updateAttributes({ caption: next === '' ? null : next })
                        }}
                        onLeave={() => editor.commands.focus()}
                    />
                </figure>
            )}
        </NodeViewWrapper>
    )
}
