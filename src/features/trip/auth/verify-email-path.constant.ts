import { VERIFY_EMAIL_PATH } from '@shared/trip/constants/route'

/** Where the visitor goes right after signing up. */
export const VERIFY_EMAIL_SENT_PATH = `${VERIFY_EMAIL_PATH}?sent=1`

/** Where the link in the mail leads back to. The auth server adds `error` to it when the link does not work. */
export const VERIFY_EMAIL_DONE_PATH = `${VERIFY_EMAIL_PATH}?verified=1`
