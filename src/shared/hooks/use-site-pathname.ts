'use client'

import { usePathname } from 'next/navigation'
import { toPublicPathname } from '@shared/constants/site'

export const useSitePathname = () => toPublicPathname(usePathname())
