'use client'

import type { ChainedCommands } from '@tiptap/core'
import { FileText } from 'lucide-react'
import { comparePositions } from '@entities/memo/page/page-position'
import { isListed } from '@entities/memo/page/page-tree'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'

type PageChoicesOptions = { text: string; limit: number }

/** Finds memos by what they are called, for a word at the cursor. Without a word the ones that were edited last come first. */
export const usePageChoices = (ownPageId: string) => {
    const { pages } = useMemoState()
    const getName = usePageName()

    return ({ text, limit }: PageChoicesOptions) => {
        const words = text.toLowerCase().split(' ').filter(Boolean)
        const isCalled = (name: string) => words.every((word) => name.toLowerCase().includes(word))
        return [...pages.values()]
            .filter((page) => page.kind === 'page' && isListed(page) && page.id !== ownPageId && isCalled(getName(page)))
            .toSorted((left, right) => comparePositions(right.updatedAt, left.updatedAt))
            .slice(0, limit)
            .map((page) => ({ id: page.id, label: getName(page), Icon: FileText }))
    }
}

/** Puts the name of a memo between the letters. The name follows the memo when it is renamed. */
export const insertPageMention = (chain: ChainedCommands, range: { from: number; to: number }, pageId: string) =>
    chain.insertContentAt(range, [
        { type: 'pageMention', attrs: { pageId } },
        { type: 'text', text: ' ' },
    ])
