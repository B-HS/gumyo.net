import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import { NO_PLAY_LAMP, type Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import { CHECKER_FILTER_ALL, CHECKER_RANK_NONE, type CheckerView } from '@shared/iidx-rank/constants/checker'

const TITLE_SORT_LOCALE = 'ja'

type FilterChartsOptions = {
    charts: readonly Chart[]
    recordsByChartId: ReadonlyMap<string, ChartRecord>
    view: CheckerView
    locale: string
}

export const filterCharts = ({ charts, recordsByChartId, view, locale }: FilterChartsOptions) => {
    const { mode, difficulty, version, rank, isPersonalOnly, isUnplayedOnly } = view
    const search = view.search.trim().toLocaleLowerCase(locale)

    const isRankMatched = (chartRank: Chart['normalRank']) => {
        if (rank === CHECKER_FILTER_ALL) return true
        return rank === CHECKER_RANK_NONE ? chartRank === null : chartRank === rank
    }

    return charts
        .filter((chart) => {
            const isPersonal = mode === 'normal' ? chart.normalPersonal : chart.hardPersonal
            const lamp = recordsByChartId.get(chart.id)?.lamp ?? NO_PLAY_LAMP

            return (
                chart.title.toLocaleLowerCase(locale).includes(search) &&
                (difficulty === CHECKER_FILTER_ALL || chart.difficulty === difficulty) &&
                (version === CHECKER_FILTER_ALL || chart.version === version) &&
                isRankMatched(mode === 'normal' ? chart.normalRank : chart.hardRank) &&
                (!isPersonalOnly || isPersonal) &&
                (!isUnplayedOnly || lamp === NO_PLAY_LAMP)
            )
        })
        .toSorted((left, right) => left.title.localeCompare(right.title, TITLE_SORT_LOCALE))
}

export const countActiveFilters = ({ search, difficulty, version, rank, isPersonalOnly, isUnplayedOnly }: CheckerView) =>
    [
        search.trim() !== '',
        difficulty !== CHECKER_FILTER_ALL,
        version !== CHECKER_FILTER_ALL,
        rank !== CHECKER_FILTER_ALL,
        isPersonalOnly,
        isUnplayedOnly,
    ].filter(Boolean).length
