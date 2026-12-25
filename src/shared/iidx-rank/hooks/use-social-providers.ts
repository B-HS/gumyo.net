'use client'

import { useContext } from 'react'

import { SocialProvidersContext } from '@shared/iidx-rank/providers/social-providers-context'

export const useSocialProviders = () => useContext(SocialProvidersContext)
