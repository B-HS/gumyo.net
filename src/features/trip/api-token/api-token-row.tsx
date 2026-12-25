import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import type { ApiToken } from '@entities/trip/developer-api/token.validate'
import { getApiTokenStatus } from '@features/trip/api-token/api-token-status'
import { ListRow } from '@shared/ui/list-row'

export type ApiTokenRowProps = {
    token: ApiToken
    /** Time in milliseconds that the expiry is compared with. */
    now: number
    onRevoke: (token: ApiToken, button: HTMLButtonElement) => void
}

const STATUS_VARIANT = { active: 'success', expired: 'warning', revoked: 'secondary' } as const

export const ApiTokenRow: FC<ApiTokenRowProps> = ({ token, now, onRevoke }) => {
    const t = useTranslations('developerApi')
    const status = getApiTokenStatus(token, now)

    return (
        <ListRow
            title={token.label}
            description={
                <code translate='no' className='font-mono'>
                    {token.tokenPrefix}…{token.tokenLast4}
                </code>
            }
            trailing={
                <>
                    <Badge variant={STATUS_VARIANT[status]}>{t(status)}</Badge>
                    {status === 'revoked' ? null : (
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            aria-label={`${t('revoke')}, ${token.label}`}
                            onClick={({ currentTarget }) => onRevoke(token, currentTarget)}>
                            {t('revoke')}
                        </Button>
                    )}
                </>
            }
        />
    )
}
