'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import type { Peer } from '@entities/memo/live/presence'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useIsShared, usePagePeople } from '@features/memo/people/use-page-people'
import { useMe } from '@features/memo/database/use-me'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** Somebody else on the page, with a color that is the same on every device. */
export type ShownPeer = Peer & { name: string; image: string | null; tone: number }

type PeersOfPage = { pageId: string; peers: readonly Peer[] }

const NOBODY: readonly ShownPeer[] = []
const TONE_COUNT = 6

const getTone = (userId: string) => [...userId].reduce((sum, character) => (sum * 31 + (character.codePointAt(0) ?? 0)) % 9973, 7) % TONE_COUNT

/** Who else has the page open. Nobody is looked for on a page that only the user sees. */
export const usePeers = (page: MemoPage | undefined): readonly ShownPeer[] => {
    const [found, setFound] = useState<PeersOfPage | null>(null)

    const t = useTranslations('memo.presence')
    const { presence } = useMemoStore()
    const me = useMe()
    const people = usePagePeople(page)
    const isShared = useIsShared(page)
    const pageId = isShared && page?.encryption === null && page.trashedAt === null ? page.id : null

    useEffect(() => {
        if (pageId === null) return
        return presence.join(pageId, (peers) => setFound({ pageId, peers }))
    }, [pageId, presence])

    if (found === null || found.pageId !== pageId || found.peers.length === 0) return NOBODY
    return found.peers.map((peer) => {
        const person = people.find(({ id }) => id === peer.userId)
        const name = peer.userId === me ? t('me') : (person?.name ?? t('somebody'))
        return { ...peer, name, image: person?.image ?? null, tone: getTone(peer.userId) }
    })
}
