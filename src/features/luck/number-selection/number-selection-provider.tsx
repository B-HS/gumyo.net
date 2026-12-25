'use client'

import { useState, type FC, type PropsWithChildren } from 'react'
import { z } from 'zod'
import { NumberSelectionContext, type NumberMode } from '@features/luck/number-selection/use-number-selection'
import { readStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'
import { LOTTO_NUMBERS, MY_NUMBER_COUNT } from '@shared/luck/constants/lotto'

const MY_NUMBERS_KEY = 'luck:my-numbers'

const myNumbersSchema = z
    .array(z.number().refine((number) => LOTTO_NUMBERS.includes(number)))
    .max(MY_NUMBER_COUNT)
    .refine((numbers) => new Set(numbers).size === numbers.length)

const parseMyNumbers = (value: string | null) => parseStoredJson(value, myNumbersSchema) ?? []

const saveMyNumbers = (numbers: number[]) => writeStoredValue(MY_NUMBERS_KEY, JSON.stringify(numbers))

const toggleMyNumber = (number: number) => {
    const numbers = parseMyNumbers(readStoredValue(MY_NUMBERS_KEY))

    if (numbers.includes(number)) {
        saveMyNumbers(numbers.filter((other) => other !== number))
        return
    }
    if (numbers.length < MY_NUMBER_COUNT) saveMyNumbers([...numbers, number])
}

export const NumberSelectionProvider: FC<PropsWithChildren> = ({ children }) => {
    const [mode, setMode] = useState<NumberMode>('winning')
    const [focusedNumber, setFocusedNumber] = useState<number | null>(null)
    const myNumbers = parseMyNumbers(useStoredValue(MY_NUMBERS_KEY))

    const toggleFocusedNumber = (number: number) => setFocusedNumber((current) => (current === number ? null : number))

    const toggleNumber = (number: number) => {
        if (mode === 'mine') {
            toggleMyNumber(number)
            return
        }
        toggleFocusedNumber(number)
    }

    const selectWinningNumber = (number: number) => {
        if (mode === 'winning') {
            toggleFocusedNumber(number)
            return
        }
        setMode('winning')
        setFocusedNumber(number)
    }

    const clear = () => {
        if (mode === 'mine') {
            saveMyNumbers([])
            return
        }
        setFocusedNumber(null)
    }

    return (
        <NumberSelectionContext value={{ mode, focusedNumber, myNumbers, setMode, toggleNumber, selectWinningNumber, clear }}>
            {children}
        </NumberSelectionContext>
    )
}
