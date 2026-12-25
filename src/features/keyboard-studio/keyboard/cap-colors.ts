import { normalizeHexColor } from '@shared/lib/hex-color'
import { clamp } from '@shared/lib/math'

const HEX_CHANNEL_PATTERN = /[\da-f]{2}/g
const HEX_RADIX = 16
const HEX_CHANNEL_LENGTH = 2
const CHANNEL_MAX = 255

const scaleChannel = (channel: string, factor: number) =>
    clamp(Math.round(Number.parseInt(channel, HEX_RADIX) * factor), 0, CHANNEL_MAX)
        .toString(HEX_RADIX)
        .padStart(HEX_CHANNEL_LENGTH, '0')

export const scaleColor = (color: string, factor: number) => {
    const hexColor = normalizeHexColor(color)
    if (hexColor === null) return color

    return hexColor.replace(HEX_CHANNEL_PATTERN, (channel) => scaleChannel(channel, factor))
}
