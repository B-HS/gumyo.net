import type { TableSnapshot, TableSnapshotEntry, TableSnapshotRecord } from '@entities/rbms/table-snapshot/table-snapshot.schema'

export const createTableEntry = (md5Start: string, level: string, title: string, changes: Partial<TableSnapshotEntry> = {}): TableSnapshotEntry => ({
    md5: md5Start.padEnd(32, '0'),
    level,
    title,
    artist: 'artist',
    url: '',
    url_diff: '',
    name_diff: '',
    ...changes,
})

export const createTableRecord = (
    clear: TableSnapshotRecord['clear'],
    exScore: number,
    changes: Partial<TableSnapshotRecord> = {},
): TableSnapshotRecord => ({
    clear,
    assist_grade: 0,
    ex_score: exScore,
    minbp: 3,
    max_combo: 500,
    total_notes: 1000,
    played_at: Date.UTC(2026, 9, 14, 1, 0),
    scratch_auto: false,
    ...changes,
})

export const createTableSnapshot = (levels: TableSnapshot['levels']): TableSnapshot => {
    const entryCount = levels.reduce((total, { entries }) => total + entries.length, 0)

    return {
        table: {
            id: 'insane1',
            name: '発狂BMS難易度表',
            symbol: '★',
            entry_count: entryCount,
            level_count: levels.length,
            last_update: '2017.02.05',
            levels: levels.map(({ level, entries }) => ({ level, count: entries.length })),
            standard_paths: { page: '/tables/insane1', header: '/tables/insane1/header.json', data: '/tables/insane1/data.json' },
            source: null,
        },
        levels,
    }
}
