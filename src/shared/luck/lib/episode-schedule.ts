const FIRST_SALE_END = Date.parse('2002-12-07T20:00:00+09:00')
const FIRST_RESULT_TIME = Date.parse('2002-12-07T22:00:00+09:00')
const FIRST_DRAW_DAY = Date.parse('2002-12-07T00:00:00Z')
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000
const DATE_LENGTH = 'yyyy-mm-dd'.length

const getWeekOffset = (episode: number) => (episode - 1) * MS_PER_WEEK

export const getLatestEpisode = (now = new Date()) => Math.floor((now.getTime() - FIRST_RESULT_TIME) / MS_PER_WEEK) + 1

export const getDrawDate = (episode: number) =>
    new Date(FIRST_DRAW_DAY + getWeekOffset(episode)).toISOString().slice(0, DATE_LENGTH).replaceAll('-', '')

export const hasDrawStarted = (episode: number, now = new Date()) => now.getTime() >= FIRST_SALE_END + getWeekOffset(episode)
