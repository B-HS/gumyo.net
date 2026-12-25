import { syncCatalogFromSource } from '@entities/iidx-rank/catalog/catalog.storage'
import { toLoggableError } from '@shared/api/api-error'
import { getDb } from '@shared/iidx-rank/server/db/get-db'

if (import.meta.main) {
    try {
        const db = getDb()
        try {
            process.stdout.write(`${JSON.stringify(await syncCatalogFromSource(), null, 2)}\n`)
        } finally {
            db.$client.close()
        }
    } catch (error) {
        console.error('곡 목록 원본 동기화에 실패했습니다.', toLoggableError(error))
        process.exitCode = 1
    }
}
