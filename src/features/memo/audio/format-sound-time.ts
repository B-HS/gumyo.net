const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
const PART_LENGTH = 2

const toPart = (value: number) => String(value).padStart(PART_LENGTH, '0')

/** Writes a place in a sound, such as `4:07` or `1:02:30`. */
export const formatSoundTime = (ms: number) => {
    const seconds = Math.max(0, Math.floor(ms / MS_PER_SECOND))
    const minutes = Math.floor(seconds / SECONDS_PER_MINUTE)
    const hours = Math.floor(minutes / SECONDS_PER_MINUTE)
    const rest = toPart(seconds % SECONDS_PER_MINUTE)
    return hours === 0 ? `${minutes}:${rest}` : `${hours}:${toPart(minutes % SECONDS_PER_MINUTE)}:${rest}`
}
