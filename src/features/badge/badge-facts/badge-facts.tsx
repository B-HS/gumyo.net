import type { FC } from 'react'
import { getImageScale, type ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { FactList } from '@shared/ui/fact-list'

type BadgeFactsProps = {
    badge: Badge
    imageFormat: ImageFormat
}

const KOREAN_FONT = 'Noto Sans KR'
const FALLBACK_FONT = 'Pretendard'
const HANGUL_PATTERN = /\p{Script=Hangul}/u
const UNDRAWABLE_PATTERN =
    /\p{Emoji_Presentation}|(?=\p{L})[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Common}]/u

const describeHangul = ({ text, font, googleFont }: Badge) => {
    if (googleFont.trim()) return `${FALLBACK_FONT} when the font has none`
    if (UNDRAWABLE_PATTERN.test(text)) return <span className='text-warning'>Some characters cannot be drawn</span>

    const hangulFont = font === KOREAN_FONT ? KOREAN_FONT : FALLBACK_FONT

    return HANGUL_PATTERN.test(text) ? `Drawn with ${hangulFont}` : `${hangulFont} when needed`
}

const describeIcon = ({ icon, iconUrl }: Badge) => {
    if (iconUrl) return `From ${new URL(iconUrl).host}`

    return icon ? 'Built in' : 'None'
}

const describeOutput = ({ width, height }: Badge, imageFormat: ImageFormat) => {
    const scale = getImageScale(imageFormat)

    return imageFormat === 'svg' ? 'SVG' : `${width * scale} × ${height * scale} px PNG`
}

export const BadgeFacts: FC<BadgeFactsProps> = ({ badge, imageFormat }) => (
    <FactList
        items={[
            {
                id: 'font',
                label: 'Font',
                value: badge.googleFont.trim() ? `${badge.googleFont.trim()}, from Google Fonts` : `${badge.font}, kept on the server`,
            },
            { id: 'hangul', label: <span lang='ko'>한글</span>, value: describeHangul(badge) },
            { id: 'icon', label: 'Icon', value: describeIcon(badge) },
            { id: 'output', label: 'Output', value: describeOutput(badge, imageFormat) },
        ]}
    />
)
