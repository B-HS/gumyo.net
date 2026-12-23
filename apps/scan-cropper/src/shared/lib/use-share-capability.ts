'use client'

import { useSyncExternalStore } from 'react'
import { isFileShareSupported, isMobileShareContext } from '@shared/lib/share-image'

export type ShareCapability = {
    supported: boolean
    mobile: boolean
}

const SERVER_SHARE_CAPABILITY: ShareCapability = { supported: false, mobile: false }
const subscribe = () => () => undefined
let clientShareCapability: ShareCapability | null = null

const getClientShareCapability = (): ShareCapability => {
    if (!clientShareCapability) {
        clientShareCapability = {
            supported: isFileShareSupported(),
            mobile: isMobileShareContext(),
        }
    }

    return clientShareCapability
}

const getServerShareCapability = (): ShareCapability => SERVER_SHARE_CAPABILITY

export const useShareCapability = () => useSyncExternalStore(subscribe, getClientShareCapability, getServerShareCapability)
