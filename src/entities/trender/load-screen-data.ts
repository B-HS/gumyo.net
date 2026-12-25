import 'server-only'
import { runAction } from '@shared/api/run-action'

/**
 * Loads data for a screen and returns a failure as a result, so the screen keeps its frame and shows a notice in place of the data.
 * `notFound` and `redirect` are thrown again. Only the code and the status of a failure are logged.
 */
export const loadScreenData = async <Data>(load: () => Promise<Data>) => {
    const result = await runAction(load)
    if (!result.success) console.error(`[trender] 화면의 자료를 읽지 못했다: ${result.error.code} (${result.error.status})`)
    return result
}
