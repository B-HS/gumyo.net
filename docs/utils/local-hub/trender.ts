import { resolve } from 'node:path'
import { getSessionToken } from './accounts'
import { run } from './commands'
import { createDatabase, runSql } from './database'
import { SEED_USER_ID } from './seeds/hub'
import type { Slot } from './slot'

const DATABASE_SCHEMA = './entities/db/schema.ts'

const createCopySql = (source: string, ownerId: string) => {
    const userIds = `('${ownerId}', '${SEED_USER_ID}')`
    return `
        INSERT INTO sources (id, kind, value, stage, vendor, last_used_at)
            SELECT id, 'web', value, 'active', vendor, last_received_at + INTERVAL 9 HOUR FROM ${source}.trender_sources;
        INSERT INTO articles (id, source_id, url, lang, title_original, title_translated_ko, content_original, published_at, fetched_at)
            SELECT id, source_id, url, lang, title_original, title_translated_ko, content_original, published_at, fetched_at + INTERVAL 9 HOUR
            FROM ${source}.trender_articles;
        INSERT INTO keywords_extracted (id, article_id, keyword) SELECT id, article_id, keyword FROM ${source}.trender_article_keywords;
        INSERT INTO reports (id, kind, lang, vendor, period_start, period_end, title, markdown, created_at)
            SELECT id, kind, lang, vendor, period_start, period_end, title, markdown, created_at + INTERVAL 9 HOUR FROM ${source}.trender_reports;
        INSERT INTO report_items (report_id, \`rank\`, article_id) SELECT report_id, citation_number, article_id FROM ${source}.trender_report_items;
        INSERT INTO users (id, username) SELECT id, name FROM ${source}.user WHERE id IN ${userIds};
        INSERT INTO favorites (user_id, target_type, target_id)
            SELECT user_id, 'article', article_id FROM ${source}.trender_article_bookmarks WHERE user_id IN ${userIds};
        INSERT INTO favorites (user_id, target_type, target_id)
            SELECT user_id, 'report', report_id FROM ${source}.trender_report_bookmarks WHERE user_id IN ${userIds};
        INSERT INTO article_views (user_id, article_id)
            SELECT user_id, article_id FROM ${source}.trender_article_views WHERE user_id IN ${userIds};
        INSERT INTO sessions (id, user_id, expires_at) VALUES
            ('${getSessionToken('admin')}', '${ownerId}', '2036-01-01'),
            ('${getSessionToken('user')}', '${SEED_USER_ID}', '2036-01-01');
    `
}

export const createOldTrenderDatabase = async (slot: Slot, oldAppDirectory: string, ownerId: string) => {
    const [schema] = await Promise.all([
        run([resolve(oldAppDirectory, 'node_modules/.bin/drizzle-kit'), 'export', '--dialect', 'mysql', '--schema', DATABASE_SCHEMA], {
            cwd: oldAppDirectory,
        }),
        createDatabase(slot.databases.old),
    ])
    await runSql(schema.slice(schema.indexOf('CREATE TABLE')), slot.databases.old)
    await runSql(createCopySql(slot.databases.hub, ownerId), slot.databases.old)
}
