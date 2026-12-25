'use client'

import { useState } from 'react'

/** Returns the value, or the last one that was not `null`, so that a window keeps its text while it fades out. */
export const useLastPresent = <Value>(value: Value | null) => {
    const [lastValue, setLastValue] = useState(value)
    if (value !== null && value !== lastValue) setLastValue(value)
    return value ?? lastValue
}
