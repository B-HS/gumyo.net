import 'server-only'
import { timingSafeEqual } from 'node:crypto'

export const isCronAuthorized = (request: Request, secret: string | undefined) => {
    if (!secret) return false

    const supplied = Buffer.from(request.headers.get('authorization') ?? '')
    const expected = Buffer.from(`Bearer ${secret}`)
    return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}
