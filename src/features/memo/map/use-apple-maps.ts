'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale } from 'next-intl'
import { appleMapsQueryOptions } from '@entities/memo/maps/apple-maps.query'

/** The maps of Apple, `undefined` while they load, and `null` for everybody who cannot have them. */
export const useAppleMaps = ({ isWanted = true }: { isWanted?: boolean } = {}) => {
    const { data, isError } = useQuery({ ...appleMapsQueryOptions(useLocale()), enabled: isWanted })
    return isError ? null : data
}
