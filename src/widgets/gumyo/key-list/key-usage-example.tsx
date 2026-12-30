import type { FC } from 'react'
import { UsageExample } from '@features/gumyo/credential-issue-dialog/usage-example'
import { createHubUrl } from '@shared/api/hub-url'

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

    return <UsageExample header={header} credential='키를' command={command} />
}
