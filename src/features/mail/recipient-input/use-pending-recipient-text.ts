'use client'

import { useState } from 'react'

export const usePendingRecipientText = () => {
    const [fieldIdsWithText, setFieldIdsWithText] = useState<string[]>([])

    const handlePendingTextChange = (fieldId: string) => (hasPendingText: boolean) =>
        setFieldIdsWithText((prev) => {
            const others = prev.filter((id) => id !== fieldId)
            return hasPendingText ? [...others, fieldId] : others
        })

    return { hasPendingRecipientText: fieldIdsWithText.length > 0, handlePendingTextChange }
}
