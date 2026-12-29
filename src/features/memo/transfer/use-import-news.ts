'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent } from 'react'
import { toast } from 'sonner'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

type ImportNewsOptions = { /** The dialog says the same. */ isShown: boolean; onOpen: () => void }

/** Tells when an import has ended or stopped while the user did something else, and when one is left from before. */
export const useImportNews = ({ isShown, onOpen }: ImportNewsOptions) => {
    const t = useTranslations('memo')
    const { imports } = useMemoStore()

    const tell = useEffectEvent((key: 'finishedNews' | 'stoppedNews' | 'leftNews') => {
        if (!isShown) toast(t(`transfer.${key}`), { action: { label: t('transfer.show'), onClick: onOpen } })
    })

    useEffect(() => {
        const last = { status: imports.getState().status }
        const unsubscribe = imports.subscribe(() => {
            const { status, failure } = imports.getState()
            if (status === last.status) return
            last.status = status
            if (status === 'done') tell('finishedNews')
            if (status === 'waiting' && failure !== null) tell('stoppedNews')
        })
        const restore = async () => {
            if (await imports.restore()) tell('leftNews')
        }
        void restore()
        return unsubscribe
    }, [imports])
}
