import type { FC } from 'react'
import { Timestamp, type TimestampProps } from '@shared/ui/timestamp'

export type EpochTimeProps = Omit<TimestampProps, 'value'> & { value: number }

const MISSING = '—'

/** `Timestamp` for the whole milliseconds that the server sends. The game writes some of them, so one that is no date becomes a dash. */
export const EpochTime: FC<EpochTimeProps> = ({ value, ...props }) => {
    const date = new Date(value)

    return Number.isNaN(date.getTime()) ? MISSING : <Timestamp value={date.toISOString()} {...props} />
}
