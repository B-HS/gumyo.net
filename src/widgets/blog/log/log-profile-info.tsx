import type { FC } from 'react'
import { FactList } from '@shared/ui/fact-list'
import type { LogProfileInfoItem } from '@widgets/blog/log/log-profile-info-items'
import { LogProfileLink } from '@widgets/blog/log/log-profile-link'

export type LogProfileInfoProps = { items: readonly LogProfileInfoItem[] }

export const LogProfileInfo: FC<LogProfileInfoProps> = ({ items }) => (
    <FactList
        items={items.map(({ id, label, value, href, isMono, Icon }) => ({
            id,
            isMono,
            label: (
                <span className='inline-flex items-baseline gap-2'>
                    <Icon aria-hidden='true' className='size-3.5 shrink-0 self-center' />
                    {label}
                </span>
            ),
            value: href ? <LogProfileLink href={href}>{value}</LogProfileLink> : value,
        }))}
    />
)
