import { Database } from 'bun:sqlite'

const FIRST_DRAW_AT = Date.parse('2002-12-07T00:00:00Z')
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000
const RESULT_COUNT = 60
const NUMBER_COUNT = 45
const PICKED_COUNT = 7
const NUMBER_STEP = 13
const EPISODE_STEP = 7
const SALES_PER_EPISODE = 118_000_000_000

const [databasePath = '', schemaPath = ''] = Bun.argv.slice(2)

const toDrawDate = (episode: number) => new Date(FIRST_DRAW_AT + (episode - 1) * MS_PER_WEEK).toISOString().slice(0, 10).replaceAll('-', '')

const pickNumbers = (episode: number) => {
    const numbers = Array.from({ length: PICKED_COUNT }, (_, index) => ((episode * EPISODE_STEP + index * NUMBER_STEP) % NUMBER_COUNT) + 1)
    return { numbers: numbers.slice(0, -1).toSorted((left, right) => left - right), bonus: numbers.at(-1) ?? 1 }
}

const createResult = (episode: number) => {
    const { numbers, bonus } = pickNumbers(episode)
    const firstWinners = 8 + (episode % 9)
    const firstTotal = 26_000_000_000 + (episode % 11) * 350_000_000
    return {
        episode_id: episode,
        ...Object.fromEntries(numbers.map((number, index) => [`num${index + 1}`, number])),
        bonus_num: bonus,
        draw_date: toDrawDate(episode),
        rank1_winners: firstWinners,
        rank1_prize: Math.floor(firstTotal / firstWinners),
        rank1_total_prize: firstTotal,
        rank2_winners: 70,
        rank2_prize: 62_000_000,
        rank2_total_prize: 4_340_000_000,
        rank3_winners: 2900,
        rank3_prize: 1_500_000,
        rank3_total_prize: 4_350_000_000,
        rank4_winners: 146_000,
        rank4_prize: 50_000,
        rank4_total_prize: 7_300_000_000,
        rank5_winners: 2_410_000,
        rank5_prize: 5000,
        rank5_total_prize: 12_050_000_000,
        total_sales: SALES_PER_EPISODE,
        related_sales: SALES_PER_EPISODE / 2,
        win_type1: firstWinners - 3,
        win_type2: 2,
        win_type3: 1,
        total_winners: 2_558_970 + firstWinners,
    }
}

const database = new Database(databasePath, { create: true })
const schema = await Bun.file(schemaPath).text()
database.run(schema.slice(schema.indexOf('CREATE TABLE')))

const latestEpisode = Math.floor((Date.now() - FIRST_DRAW_AT) / MS_PER_WEEK) + 1
const episodes = Array.from({ length: latestEpisode }, (_, index) => index + 1)
const results = episodes.slice(-RESULT_COUNT).map(createResult)
const columns = Object.keys(results[0] ?? {})

const insertEpisode = database.prepare('INSERT INTO episodes (id, draw_date, is_drawn) VALUES (?, ?, ?)')
const insertResult = database.prepare(`INSERT INTO lotto_results (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
database.transaction(() => {
    episodes.forEach((episode) => insertEpisode.run(episode, toDrawDate(episode), episode > latestEpisode - RESULT_COUNT))
    results.forEach((result) => insertResult.run(...Object.values(result)))
})()
database.close()
