import { z } from 'zod'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants/auth'

type PasswordMessages = { tooShort: string; tooLong: string }

export const createPasswordSchema = ({ tooShort, tooLong }: PasswordMessages) =>
    z.string().min(PASSWORD_MIN_LENGTH, tooShort).max(PASSWORD_MAX_LENGTH, tooLong)
