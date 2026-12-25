'use client'

import { COARSE_POINTER_MEDIA_QUERY } from '@shared/constants/media-query'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { CHECKER_TOUCH_HINT_DISMISSED_VALUE } from '@shared/iidx-rank/constants/checker'
import { CHECKER_TOUCH_HINT_STORAGE_KEY } from '@shared/iidx-rank/constants/site'

export const useIsCheckerTouchHintVisible = () => {
    const isCoarsePointer = useMediaQuery(COARSE_POINTER_MEDIA_QUERY)
    const isDismissed = useStoredValue(CHECKER_TOUCH_HINT_STORAGE_KEY) === CHECKER_TOUCH_HINT_DISMISSED_VALUE

    return isCoarsePointer && !isDismissed
}

export const dismissCheckerTouchHint = () => {
    writeStoredValue(CHECKER_TOUCH_HINT_STORAGE_KEY, CHECKER_TOUCH_HINT_DISMISSED_VALUE)
}
