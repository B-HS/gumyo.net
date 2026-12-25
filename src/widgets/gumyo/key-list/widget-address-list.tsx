import type { FC } from 'react'
import type { IssuedSpotifyWidget } from '@entities/gumyo/spotify/spotify.schema'
import { CopyButton } from '@shared/ui/copy-button'

type WidgetAddressListProps = { urls: IssuedSpotifyWidget['urls'] }

const ADDRESSES = [
    { key: 'image', label: '그림 주소' },
    { key: 'widget', label: '위젯 주소' },
    { key: 'data', label: '자료 주소' },
] as const satisfies readonly { key: keyof WidgetAddressListProps['urls']; label: string }[]

/** The three addresses of a new widget. They hold its token, so they cannot be shown again either. */
export const WidgetAddressList: FC<WidgetAddressListProps> = ({ urls }) => (
    <ul className='flex min-w-0 flex-col gap-3.5'>
        {ADDRESSES.map(({ key, label }) => (
            <li key={key} className='flex min-w-0 flex-col gap-1.5'>
                <div className='flex items-center justify-between gap-3'>
                    <span className='text-xs leading-4 font-medium'>{label}</span>
                    <CopyButton
                        text={urls[key]}
                        label='복사'
                        aria-label={`${label} 복사`}
                        messages={{ success: `${label} 복사됨`, error: `${label} 복사 실패` }}
                    />
                </div>
                <code translate='no' className='block border border-border bg-muted/40 px-2.5 py-2 font-mono text-2xs leading-4 break-all select-all'>
                    {urls[key]}
                </code>
            </li>
        ))}
    </ul>
)
