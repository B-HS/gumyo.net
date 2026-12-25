import 'server-only'

type WithSessionOptions<Session> = { getSession: () => Promise<Session | null>; onUnauthorized: () => Response }

export const createWithSession =
    <Session>({ getSession, onUnauthorized }: WithSessionOptions<Session>) =>
    <Context>(handler: (request: Request, context: Context, session: Session) => Promise<Response>) =>
    async (request: Request, context: Context) => {
        const session = await getSession()
        return session === null ? onUnauthorized() : handler(request, context, session)
    }
