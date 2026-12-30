'use client'

import type { FC } from 'react'
import type { MemoCover } from '@entities/memo/page/page.schema'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { CoverColor, CoverPicture } from '@features/memo/page-look/cover-frame'

const FileCover: FC<{ fileId: string; offset: number }> = ({ fileId, offset }) => {
    const { info, thumbnail, url } = useMemoFile(fileId, true)
    const isPicture = info === null || info.kind === 'image'
    return <CoverPicture source={isPicture ? (url ?? thumbnail) : thumbnail} offset={offset} />
}

/** The color or the picture over a memo. A picture of another site is left out, because the app shows none of others. */
export const PageCover: FC<{ cover: MemoCover | null }> = ({ cover }) => {
    if (cover === null || cover.type === 'url') return null
    return cover.type === 'color' ? <CoverColor color={cover.color} /> : <FileCover fileId={cover.fileId} offset={cover.offset} />
}
