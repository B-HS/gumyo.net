import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { readSession } from '@entities/iidx-rank/auth/session.server'

/** Returns the signed-in user for the shell, `null` for a visitor who is signed out, and `undefined` when the session could not be read. */
export const readShellViewer = async () => {
    try {
        const session = await readSession()
        if (session === null) return null

        const { id, name, email } = session.user
        return { id, name, email }
    } catch (error) {
        unstable_rethrow(error)
        return undefined
    }
}
