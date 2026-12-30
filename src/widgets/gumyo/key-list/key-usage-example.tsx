import type { FC } from 'react'
import { createHubUrl } from '@shared/api/hub-url'
import { createCopyMessages } from '@shared/gumyo/lib/create-copy-messages'
import { CopyButton } from '@shared/ui/copy-button'

type KeyUsageExampleProps = { kind: 'weather' | 'spotify' }

const KEY_PLACEHOLDER = '발급한_키'
const REQUEST = {
    weather: { header: 'x-weather-key', path: '/api/weather/current', query: { nx: 60, ny: 127 } },
    spotify: { header: 'x-spotify-key', path: '/api/spotify/now-playing', query: {} },
} as const satisfies Record<KeyUsageExampleProps['kind'], unknown>

/** One request that works with the issued key. The key itself is not in it. */
export const KeyUsageExample: FC<KeyUsageExampleProps> = ({ kind }) => {
    const { header, path, query } = REQUEST[kind]
    const command = `curl -H '${header}: ${KEY_PLACEHOLDER}' '${createHubUrl(path, query)}'`

    return (
        <div className='flex min-w-0 flex-col items-start gap-2'>
            <p className='text-2xs leading-relaxed text-muted-foreground'>
                요청의 <code className='font-mono text-foreground'>{header}</code> 머리글에 키를 넣습니다.
            </p>
            <code translate='no' className='block w-full border border-border bg-muted/40 px-2.5 py-2 font-mono text-2xs leading-4 break-all'>
                {command}
            </code>
            <CopyButton text={command} label='예시 복사' messages={createCopyMessages('예시')} />
        </div>
    )
}
