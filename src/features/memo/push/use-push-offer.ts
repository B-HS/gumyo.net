'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { canAskForPush } from '@features/memo/push/push-subscription'
import { usePush } from '@features/memo/push/use-push'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const OFFERED_KEY = 'memo-push-offered'
const OFFER_DURATION_MS = 12_000

/** Offers once to tell the user of reminders while the app is closed. The browser itself is asked only after a press. */
export const usePushOffer = () => {
    const t = useTranslations('memo')
    const { start } = usePush()

    const offer = () => {
        if (!canAskForPush() || readStoredValue(OFFERED_KEY) !== null) return
        writeStoredValue(OFFERED_KEY, new Date().toISOString())
        toast(t('pushOffer'), { duration: OFFER_DURATION_MS, action: { label: t('pushOfferStart'), onClick: () => void start() } })
    }

    return { offer }
}
