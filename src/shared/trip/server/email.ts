import 'server-only'
import type { User } from 'better-auth'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { escapeMarkup } from '@shared/lib/escape-markup'
import { getEnv } from '@shared/trip/server/env'

type VerificationEmailData = { user: Pick<User, 'name' | 'email'>; url: string }

const EMAIL_SUBJECT = 'Trip 이메일 주소를 인증해 주세요'
const EMAIL_TIMEOUT_MS = 10_000

/** Sends the verification mail through the mail Worker. The errors hold only a code, never the address or the link. */
export const sendVerificationEmail = async ({ user, url }: VerificationEmailData) => {
    const { EMAIL_WORKER_URL, EMAIL_WORKER_TOKEN, EMAIL_FROM } = getEnv()
    if (!EMAIL_WORKER_URL || !EMAIL_WORKER_TOKEN || !EMAIL_FROM) {
        throw new ApiError('EMAIL_DELIVERY_NOT_CONFIGURED', undefined, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
    }

    const text = `${user.name}님,\n\nTrip 가입을 완료하려면 아래 링크를 열어 이메일 주소를 인증해 주세요.\n\n${url}\n\n이 링크는 한 시간 동안 유효합니다.`
    const html = `<p>${escapeMarkup(user.name)}님,</p><p>Trip 가입을 완료하려면 아래 링크를 열어 이메일 주소를 인증해 주세요.</p><p><a href="${escapeMarkup(url)}">이메일 주소 인증하기</a></p><p>이 링크는 한 시간 동안 유효합니다.</p>`

    const response = await fetch(EMAIL_WORKER_URL, {
        method: 'POST',
        headers: { 'authorization': `Bearer ${EMAIL_WORKER_TOKEN}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: EMAIL_FROM, to: user.email, subject: EMAIL_SUBJECT, text, html }),
        signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    })
    if (!response.ok) {
        throw new ApiError(`EMAIL_DELIVERY_FAILED_${response.status}`, undefined, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
    }
}
