import { MAX_EPISODE } from '@shared/luck/constants/lotto'

export const parseEpisode = (value: string) => {
    const episode = Number(value)
    return Number.isInteger(episode) && episode >= 1 && episode <= MAX_EPISODE ? episode : null
}
