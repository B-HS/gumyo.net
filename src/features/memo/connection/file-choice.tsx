'use client'

import { useQuery } from '@tanstack/react-query'
import { File, Image as ImageIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { listAssets } from '@entities/drive/drive.api'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { useDebounce } from '@shared/hooks/use-debounce'
import { formatFileSize } from '@shared/lib/format-file-size'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { ChoiceList } from '@shared/ui/choice-list'

type FileChoiceProps = { isDisabled: boolean; onChoose: (target: ConnectionTarget) => void }

const CHOICE_LIMIT = 30
const QUERY_DELAY_MS = 300

/** The files of the storage in all folders, the newest first. */
export const FileChoice: FC<FileChoiceProps> = ({ isDisabled, onChoose }) => {
    const [text, setText] = useState('')

    const t = useTranslations('memo')
    const locale = useLocale()
    const words = useDebounce(text.trim(), QUERY_DELAY_MS)
    const { data, isPending } = useQuery({
        queryKey: MEMO_QUERY_KEY.STORED_FILES(words),
        queryFn: () => listAssets({ q: words || undefined, limit: CHOICE_LIMIT, sort: 'created', order: 'desc', uploadStatus: 'ready' }),
        retry: false,
    })

    return (
        <ChoiceList
            label={t('connection.fileSearch')}
            text={text}
            onTextChange={setText}
            choices={(data?.data ?? []).map(({ id, originalName, kind, sizeBytes, createdAt }) => ({
                id: String(id),
                title: originalName,
                detail: `${formatFileSize(sizeBytes)}, ${new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(createdAt))}`,
                icon: kind === 'image' ? <ImageIcon aria-hidden='true' /> : <File aria-hidden='true' />,
            }))}
            isLoading={isPending}
            emptyText={t('connection.fileNone')}
            isDisabled={isDisabled}
            onChoose={(id) => onChoose({ kind: 'file', assetId: Number(id) })}
        />
    )
}
