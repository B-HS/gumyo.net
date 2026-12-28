import type { FC } from 'react'

export type ApiTokenHintProps = { last4: string | null }

const TOKEN_PREFIX = 'hub_'

/** Start and end of a token, to find it in a program. Older tokens have none. */
export const ApiTokenHint: FC<ApiTokenHintProps> = ({ last4 }) =>
    last4 === null ? null : (
        <code translate='no' className='font-mono text-2xs whitespace-nowrap text-muted-foreground'>
            {TOKEN_PREFIX}…{last4}
        </code>
    )
