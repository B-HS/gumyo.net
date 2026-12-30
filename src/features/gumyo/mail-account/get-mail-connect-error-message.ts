import { MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'

const CONNECT_ERROR_MESSAGE = { ...MAIL_ERROR_MESSAGE, VALIDATION_ERROR: '입력을 확인하세요.' }

/** The sentence for a refused connection that names no field of the form. */
export const getMailConnectErrorMessage = (error: unknown, fallback: string) => getConsoleErrorMessage(error, fallback, CONNECT_ERROR_MESSAGE)
