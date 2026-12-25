'use client'

import { useSyncExternalStore } from 'react'
import { isFileShareSupported, isMobileShareContext } from '@shared/scan-cropper/lib/share-image'

export type ShareCapability = {
    isSupported: boolean
    isMobile: boolean
}

const SERVER_SHARE_CAPABILITY: ShareCapability = { isSupported: false, isMobile: false }
const subscribe = () => () => undefined
let clientShareCapability: ShareCapability | null = null

const getClientShareCapability = (): ShareCapability => {
    if (!clientShareCapability) {
        clientShareCapability = {
            isSupported: isFileShareSupported(),
            isMobile: isMobileShareContext(),
        }
    }

    return clientShareCapability
}

const getServerShareCapability = (): ShareCapability => SERVER_SHARE_CAPABILITY

export const useShareCapability = () => useSyncExternalStore(subscribe, getClientShareCapability, getServerShareCapability)
