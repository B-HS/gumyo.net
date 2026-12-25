import { run } from './commands'

const CONTAINER = process.env.HUB_API_MYSQL_CONTAINER ?? 'hub-admin-mysql'
const PORT = Number(process.env.HUB_API_MYSQL_PORT ?? 23326)
const PASSWORD = 'compare'
const ROOT_LOGIN = ['-uroot', `-p${PASSWORD}`, '--default-character-set=utf8mb4']

const runInContainer = async (command: string[], input?: string) => run(['docker', 'exec', '-i', CONTAINER, ...command], { input })

export const toSqlText = (value: string) => `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`

export const runSql = async (sql: string, database?: string) =>
    runInContainer(['mysql', ...ROOT_LOGIN, ...(database === undefined ? [] : [database])], sql)

export const hasRow = async (query: string, database: string) =>
    (await runInContainer(['mysql', ...ROOT_LOGIN, '--skip-column-names', database], query)).trim() !== ''

export const createDatabase = async (name: string) =>
    runSql(`
        DROP DATABASE IF EXISTS ${name};
        CREATE DATABASE ${name};
        CREATE USER IF NOT EXISTS ${name};
        ALTER USER ${name} IDENTIFIED BY '${PASSWORD}';
        GRANT ALL ON ${name}.* TO ${name};
    `)

export const copyDatabase = async (source: string, target: string) => {
    await createDatabase(target)
    const login = ROOT_LOGIN.join(' ')
    await runInContainer([
        'sh',
        '-c',
        `mysqldump ${login} --no-tablespaces --single-transaction --set-gtid-purged=OFF ${source} | mysql ${login} ${target}`,
    ])
}

export const dropDatabases = async (names: string[]) => {
    if (names.length === 0) return
    await runSql(names.map((name) => `DROP DATABASE IF EXISTS ${name}; DROP USER IF EXISTS ${name};`).join('\n'))
}

export const createDatabaseUrl = (name: string) => `mysql://${name}:${PASSWORD}@127.0.0.1:${PORT}/${name}`

export const createAppDatabaseUrl = (name: string) => `${createDatabaseUrl(name)}?allowPublicKeyRetrieval=true`
