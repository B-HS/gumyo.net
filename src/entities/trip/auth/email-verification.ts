import type { Env } from '@shared/trip/server/env'

type EmailEnv = Pick<Env, 'EMAIL_WORKER_URL' | 'EMAIL_WORKER_TOKEN' | 'EMAIL_FROM'>

export const isEmailVerificationEnabled = ({ EMAIL_WORKER_URL, EMAIL_WORKER_TOKEN, EMAIL_FROM }: EmailEnv) =>
    Boolean(EMAIL_WORKER_URL && EMAIL_WORKER_TOKEN && EMAIL_FROM)
