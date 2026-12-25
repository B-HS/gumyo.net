'use client'

import type { FC, PropsWithChildren } from 'react'
import type { IidxSocialProvider } from '@shared/iidx-rank/constants/auth'
import { SocialProvidersContext } from '@shared/iidx-rank/providers/social-providers-context'

type SocialProvidersProviderProps = PropsWithChildren<{
    providers: readonly IidxSocialProvider[]
}>

export const SocialProvidersProvider: FC<SocialProvidersProviderProps> = ({ providers, children }) => (
    <SocialProvidersContext.Provider value={providers}>{children}</SocialProvidersContext.Provider>
)
