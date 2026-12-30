import type { MemoVerification } from '@entities/memo/database/value.schema'
import { toDay } from '@entities/memo/database/row-period'

/** Whether the day is over up to which somebody has said that the row is right. */
export const isVerificationOver = ({ until }: MemoVerification, today: string) => until !== null && toDay(until) < today
