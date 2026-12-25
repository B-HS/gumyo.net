'use client'

import { useParams } from 'next/navigation'
import type { FC } from 'react'
import { MissingResult } from '@features/luck/missing-result/missing-result'
import { parseEpisode } from '@shared/luck/lib/parse-episode'

export const MissingEpisodeNotice: FC = () => {
    const params = useParams<{ episode: string }>()
    const episode = parseEpisode(params.episode)
    if (episode === null) return null

    return <MissingResult episode={episode} eyebrow='ERROR 404' />
}
