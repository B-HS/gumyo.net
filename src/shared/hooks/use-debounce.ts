'use client'

import { useEffect, useState } from 'react'

export const useDebounce = <Value>(value: Value, delayMs: number) => {
    const [debouncedValue, setDebouncedValue] = useState(value)

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedValue(value), delayMs)
        return () => clearTimeout(timer)
    }, [value, delayMs])

    return debouncedValue
}
