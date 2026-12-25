'use client'

import type { FC } from 'react'
import { DocumentLoading } from '@features/rirekisyo/document-loading/document-loading'
import { useToday } from '@shared/hooks/use-today'
import { fromDateOnly } from '@shared/lib/date-only'
import { DocumentCreate } from '@widgets/rirekisyo/document-create/document-create.client'

/** Waits for the browser, because the date of creation is the day of the visitor and not of the server. */
export const DocumentCreateScreen: FC = () => {
    const today = fromDateOnly(useToday())

    return today === undefined ? <DocumentLoading /> : <DocumentCreate today={today} />
}
