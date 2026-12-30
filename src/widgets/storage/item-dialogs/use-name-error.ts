'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { type DriveNameIssue, getDriveNameIssue } from '@entities/drive/drive.name'

const MESSAGE_KEY = { 'invalid': 'errorNameInvalid', 'too-long': 'errorNameTooLong' } as const satisfies Record<DriveNameIssue, string>

/** What to show below the input of a name that the server would refuse. */
export const useNameError = () => {
    const [issue, setIssue] = useState<DriveNameIssue | null>(null)
    const t = useTranslations()

    /** Whether the name can be sent. */
    const checkName = (name: string) => {
        const nextIssue = getDriveNameIssue(name)
        setIssue(nextIssue)
        return nextIssue === null
    }

    return { nameError: issue === null ? undefined : t(MESSAGE_KEY[issue]), checkName, clearNameError: () => setIssue(null) }
}
