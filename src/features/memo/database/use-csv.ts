'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { createCsvPieces, type CsvTable } from '@entities/memo/database/csv-parts'
import { databaseApi } from '@entities/memo/database/database.api'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { downloadBlob } from '@shared/lib/download-blob'
import { createFileName } from '@shared/memo/lib/create-file-name'

export type CsvResult = { rowCount: number; lostCount: number; isComplete: boolean }

/** Brings the rows of a database out to spreadsheets and in from them. The hub reads and writes the values, so it needs a connection. */
export const useCsv = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')
    const sendEverything = useSendEverything()

    const downloadCsv = async (sourceId: string, viewId: string, name: string) => {
        try {
            await sendEverything()
            downloadBlob(await databaseApi.readCsv(sourceId, viewId), createFileName(name, 'csv'))
        } catch {
            toast.error(t('database.csvFailed'))
        }
    }

    /** Sends the pieces one after the other. When one fails, the rows of those before it stay. */
    const importCsv = async (sourceId: string, table: CsvTable, onProgress: (rowCount: number) => void): Promise<CsvResult> => {
        const result = { rowCount: 0, lostCount: 0, isComplete: false }
        try {
            await sendEverything()
            for (const { csv } of createCsvPieces(table)) {
                const { source, rowCount, lostCount } = await databaseApi.addCsv(sourceId, { id: crypto.randomUUID(), csv })
                result.rowCount += rowCount
                result.lostCount += lostCount
                await store.receiveStructure({ sources: [source] })
                onProgress(result.rowCount)
            }
            result.isComplete = true
        } catch (error) {
            console.error('[memo] CSV 를 넣지 못했다', error)
        }
        await store.sync()
        return result
    }

    return { downloadCsv, importCsv }
}
