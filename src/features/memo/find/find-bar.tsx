'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { CaseSensitive, ChevronDown, ChevronUp, Replace, Search, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useEffect, useEffectEvent, useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@sharpening/core/components/input'
import { findWords, readFound, replaceMatch, replaceMatches, stepMatch, stopFinding } from '@features/memo/find/find-matches'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type FindBarProps = { editor: Editor; onClose: () => void }

const MAX_LENGTH = 200
const INPUT_CLASS =
    'h-full min-w-0 flex-1 rounded-none border-0 py-0 pe-2 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-search-cancel-button]:hidden'

const readChosenWords = ({ state: { doc, selection } }: Editor) => {
    const text = selection.$from.sameParent(selection.$to) ? doc.textBetween(selection.from, selection.to) : ''
    return text.slice(0, MAX_LENGTH)
}

/** Finds words in the text of a memo and puts others in their place. */
export const FindBar: FC<FindBarProps> = ({ editor, onClose }) => {
    const [words, setWords] = useState(() => readChosenWords(editor))
    const [isCaseSensitive, setIsCaseSensitive] = useState(false)
    const [replacement, setReplacement] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const { count, index, isEditable } = useEditorState({
        editor,
        selector: ({ editor: current }) => ({ ...readFound(current), isEditable: current.isEditable }),
    })

    const getPageName = (pageId: string) => {
        const page = pages.get(pageId)
        return page === undefined ? null : getName(page)
    }
    const look = (query: { words?: string; isCaseSensitive?: boolean }) => findWords(editor, { words, isCaseSensitive, getPageName, ...query })
    const start = useEffectEvent(() => look({}))

    const close = () => {
        onClose()
        editor.commands.focus(undefined, { scrollIntoView: false })
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') {
            event.preventDefault()
            close()
        }
    }

    const handleWordsKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
        event.preventDefault()
        stepMatch(editor, event.shiftKey ? -1 : 1)
    }

    const handleReplacementKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
        event.preventDefault()
        replaceMatch(editor, replacement ?? '')
    }

    useEffect(() => {
        start()
        return () => stopFinding(editor)
    }, [editor])

    return (
        <div
            role='search'
            aria-label={t('find.open')}
            data-slot='find-bar'
            onKeyDown={handleKeyDown}
            className='shrink-0 bg-card max-md:sticky max-md:top-sub-bar max-md:z-20 print:hidden'>
            <div className='flex h-9 items-stretch border-b border-border'>
                <label className='relative flex min-w-0 flex-1 items-stretch'>
                    <Search
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-s-3.5 inset-y-0 my-auto size-3.5 text-muted-foreground'
                    />
                    <Input
                        type='search'
                        autoFocus
                        autoComplete='off'
                        aria-label={t('find.words')}
                        placeholder={t('find.words')}
                        maxLength={MAX_LENGTH}
                        value={words}
                        onFocus={({ currentTarget }) => currentTarget.select()}
                        onChange={({ target: { value } }) => {
                            setWords(value)
                            look({ words: value })
                        }}
                        onKeyDown={handleWordsKeyDown}
                        className={`${INPUT_CLASS} ps-9.5`}
                    />
                </label>
                <p role='status' className='flex shrink-0 items-center px-3 font-mono text-2xs text-muted-foreground tabular-nums'>
                    {words === '' ? null : (
                        <>
                            <span aria-hidden='true'>{count === 0 ? '0' : `${index + 1}/${count}`}</span>
                            <span className='sr-only'>{count === 0 ? t('find.none') : t('find.count', { count, index: index + 1 })}</span>
                        </>
                    )}
                </p>
                <BarIconButton
                    label={t('find.case')}
                    line='start'
                    isActive={isCaseSensitive}
                    aria-pressed={isCaseSensitive}
                    onClick={() => {
                        setIsCaseSensitive(!isCaseSensitive)
                        look({ isCaseSensitive: !isCaseSensitive })
                    }}>
                    <CaseSensitive aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={t('find.previous')} line='start' disabled={count === 0} onClick={() => stepMatch(editor, -1)}>
                    <ChevronUp aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={t('find.next')} line='start' disabled={count === 0} onClick={() => stepMatch(editor, 1)}>
                    <ChevronDown aria-hidden='true' />
                </BarIconButton>
                {isEditable ? (
                    <BarIconButton
                        label={t('find.replaceOpen')}
                        line='start'
                        isActive={replacement !== null}
                        aria-expanded={replacement !== null}
                        onClick={() => setReplacement(replacement === null ? '' : null)}>
                        <Replace aria-hidden='true' />
                    </BarIconButton>
                ) : null}
                <BarIconButton label={t('find.close')} line='start' onClick={close}>
                    <X aria-hidden='true' />
                </BarIconButton>
            </div>
            {replacement === null || !isEditable ? null : (
                <div className='flex h-9 items-stretch border-b border-border'>
                    <Input
                        autoFocus
                        autoComplete='off'
                        aria-label={t('find.replacement')}
                        placeholder={t('find.replacement')}
                        maxLength={MAX_LENGTH}
                        value={replacement}
                        onChange={({ target: { value } }) => setReplacement(value)}
                        onKeyDown={handleReplacementKeyDown}
                        className={`${INPUT_CLASS} ps-9.5`}
                    />
                    <BarButton label={t('find.replace')} line='start' disabled={count === 0} onClick={() => replaceMatch(editor, replacement)} />
                    <BarButton
                        label={t('find.replaceAll')}
                        line='start'
                        disabled={count === 0}
                        onClick={() => toast(t('find.replaced', { count: replaceMatches(editor, replacement) }))}
                    />
                </div>
            )}
        </div>
    )
}
