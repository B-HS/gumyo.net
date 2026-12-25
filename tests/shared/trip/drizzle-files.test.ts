import { describe, expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'

const MIGRATIONS_FOLDER = join(import.meta.dir, '../../../drizzle/trip')
const APPLIED_MIGRATIONS = [
    { tag: '0000_woozy_talisman', when: 1788931074667 },
    { tag: '0001_clear_silvermane', when: 1788938597849 },
    { tag: '0002_black_rockslide', when: 1788956795840 },
    { tag: '0003_spicy_zuras', when: 1788958019660 },
    { tag: '0004_glossy_professor_monster', when: 1788959683992 },
    { tag: '0005_dry_puppet_master', when: 1788960290887 },
    { tag: '0006_groovy_cardiac', when: 1788990494711 },
    { tag: '0007_absent_santa_claus', when: 1789009120034 },
    { tag: '0008_needy_victor_mancha', when: 1789131759597 },
    { tag: '0010_trip-consent', when: 1789203168422 },
    { tag: '0011_ai', when: 1789206649431 },
    { tag: '0012_developer-api-tokens', when: 1789208015726 },
]

const journalSchema = z.object({ entries: z.array(z.object({ tag: z.string(), when: z.number() })) })

const snapshotSchema = z.object({
    tables: z.record(z.string(), z.object({ foreignKeys: z.record(z.string(), z.object({ name: z.string() })) })),
})

const readEntries = async () => journalSchema.parse(await Bun.file(join(MIGRATIONS_FOLDER, 'meta/_journal.json')).json()).entries

describe('trip migration files', () => {
    test('keeps the name and time of every applied migration', async () => {
        const entries = await readEntries()
        expect(entries.slice(0, APPLIED_MIGRATIONS.length)).toEqual(APPLIED_MIGRATIONS)
    })

    test('has one SQL file for each journal entry', async () => {
        const entries = await readEntries()
        const sqlFiles = readdirSync(MIGRATIONS_FOLDER).filter((name) => name.endsWith('.sql'))
        expect(sqlFiles.toSorted()).toEqual(entries.map(({ tag }) => `${tag}.sql`).toSorted())
    })

    test('records the foreign key names that the SQL files created', async () => {
        const entries = await readEntries()
        const sql = (await Promise.all(entries.map(({ tag }) => Bun.file(join(MIGRATIONS_FOLDER, `${tag}.sql`)).text()))).join('\n')
        const snapshots = readdirSync(join(MIGRATIONS_FOLDER, 'meta')).filter((name) => name.endsWith('_snapshot.json'))
        const latest = snapshots.toSorted().at(-1) ?? ''
        const { tables } = snapshotSchema.parse(await Bun.file(join(MIGRATIONS_FOLDER, 'meta', latest)).json())
        const names = Object.values(tables).flatMap(({ foreignKeys }) => Object.values(foreignKeys).map(({ name }) => name))
        expect(names.filter((name) => !sql.includes(`CONSTRAINT \`${name}\``))).toEqual([])
    })
})
