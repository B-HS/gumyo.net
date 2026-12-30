import { useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { foundPagesQueryOptions } from '@entities/hub-memo/hub-memo.query'
import { useDebounce } from '@shared/hooks/use-debounce'
import { ChoiceList } from '@shared/ui/choice-list'

type MemoChoiceProps = { onChoose: (pageId: string) => Promise<boolean>; onDone: () => void }

const QUERY_DELAY_MS = 300

/** Finds a memo that is there already. */
export const MemoChoice: FC<MemoChoiceProps> = ({ onChoose, onDone }) => {
    const [text, setText] = useState('')
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memoClip')
    const locale = useLocale()
    const words = useDebounce(text.trim(), QUERY_DELAY_MS)
    const { data = [], isPending: isLoading } = useQuery(foundPagesQueryOptions(words))

    const choose = async (pageId: string) => {
        setIsPending(true)
        const isDone = await onChoose(pageId)
        setIsPending(false)
        if (isDone) onDone()
    }

    const formatDay = (value: string | null) =>
        value === null ? '' : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value))

    return (
        <ChoiceList
            label={t('search')}
            text={text}
            onTextChange={setText}
            choices={data.map(({ id, title, updatedAt }) => ({
                id,
                title: title === '' ? t('untitled') : title,
                detail: formatDay(updatedAt),
                icon: <FileText aria-hidden='true' />,
            }))}
            isLoading={isLoading}
            emptyText={t('none')}
            isDisabled={isPending}
            onChoose={(id) => void choose(id)}
        />
    )
}
