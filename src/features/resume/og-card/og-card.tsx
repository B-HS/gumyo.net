import type { FC } from 'react'
import { OWNER, SITES } from '@shared/constants/site'
import type { ResumeLang } from '@shared/resume/constants/site'

const BACKGROUND_COLOR = '#ffffff'
const NAME_COLOR = '#0a0a0a'
const TEXT_COLOR = '#5d5d5d'
const SITE_HOST = SITES.resume.origin.replace('https://', '')

export const OgCard: FC<{ lang: ResumeLang }> = ({ lang }) => (
    <div
        style={{
            alignItems: 'stretch',
            background: BACKGROUND_COLOR,
            color: TEXT_COLOR,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            justifyContent: 'space-between',
            padding: 72,
            width: '100%',
        }}>
        <div style={{ display: 'flex', fontSize: 28, letterSpacing: 4 }}>RESUME</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ color: NAME_COLOR, display: 'flex', fontSize: 72, letterSpacing: -2 }}>{OWNER.name}</div>
            <div style={{ display: 'flex', fontSize: 36 }}>Frontend Engineer / AI Engineer</div>
            <div style={{ display: 'flex', fontSize: 24 }}>Next.js / React / TypeScript / Design Systems / Web Performance</div>
        </div>
        <div style={{ display: 'flex', fontSize: 22 }}>{`${SITE_HOST}/${lang}`}</div>
    </div>
)
