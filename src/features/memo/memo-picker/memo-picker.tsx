'use client'

import { FileText } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { listPages } from '@entities/memo/page/page-list'
import { findFolderOf } from '@entities/memo/page/page-tree'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ChoiceList } from '@shared/ui/choice-list'

type MemoPickerProps = {
    /** Leaves out the memos that cannot be chosen. */
    isChoosable?: (page: MemoPage) => boolean
    onChoose: (pageId: string) => Promise<unknown>
}

const LIMIT = 30

/** Finds one of the memos on this device. */
export const MemoPicker: FC<MemoPickerProps> = ({ isChoosable = () => true, onChoose }) => {
    const [text, setText] = useState('')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()

    const words = text.trim().toLocaleLowerCase()
    const found = listPages(pages, { type: 'all' })
        .filter((page) => isChoosable(page) && getName(page).toLocaleLowerCase().includes(words))
        .slice(0, LIMIT)

    const describe = (page: MemoPage) => {
        const folder = findFolderOf(pages, page)
        return folder === null ? '' : getName(folder)
    }

    const choose = async (pageId: string) => {
        setIsPending(true)
        await onChoose(pageId)
        setIsPending(false)
    }

    return (
        <ChoiceList
            label={t('event.pickMemoSearch')}
            text={text}
            onTextChange={setText}
            choices={found.map((page) => ({ id: page.id, title: getName(page), detail: describe(page), icon: <FileText aria-hidden='true' /> }))}
            isLoading={false}
            emptyText={t('connection.memoNone')}
            isDisabled={isPending}
            onChoose={(id) => void choose(id)}
        />
    )
}
