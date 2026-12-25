import { createContext } from 'react'
import type { IidxSocialProvider } from '@shared/iidx-rank/constants/auth'

export const SocialProvidersContext = createContext<readonly IidxSocialProvider[]>([])
