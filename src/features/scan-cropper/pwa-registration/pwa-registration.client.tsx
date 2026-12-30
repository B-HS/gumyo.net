'use client'

import type { FC } from 'react'
import { useServiceWorker } from '@shared/hooks/use-service-worker'

export const PwaRegistration: FC = () => {
    useServiceWorker()

    return null
}
