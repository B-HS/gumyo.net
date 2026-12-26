import { randomInt } from 'node:crypto'
import { mkdir, mkdtemp, readdir, rename, rm, stat, utimes } from 'node:fs/promises'
import { Agent, request } from 'node:https'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { $ } from 'bun'

const PREFIX = 'dep-app'
const NGINX = `${PREFIX}-nginx`
const NETWORK = `${PREFIX}-net`
const VOLUME = `${PREFIX}-images`
const PORT = 25443
const ROOT = join(import.meta.dir, '../../..')
const DAY_MS = 24 * 60 * 60 * 1000
const STATIC_KEEP_MS = 30 * DAY_MS
const HEALTH_TIMEOUT_MS = 90_000
const WORKER_TIMEOUT_MS = 30_000
const LOAD_WORKERS = 20
const FINE_STATUSES = ['200', '307']
const PAGES = [
    ['badge.localhost', '/'],
    ['portfolio.localhost', '/'],
    ['keyboard-studio.localhost', '/'],
    ['scan-cropper.localhost', '/'],
    ['blog.localhost', '/api/health'],
] as const
const CLOSED_HOST = 'calendar.localhost'
const APP_HOSTS = [...new Set(PAGES.map(([host]) => host)), CLOSED_HOST]
const HUB_HOSTS = ['iidx.localhost', 'trip.localhost', 'rbms.localhost', 'lazy.localhost']
const HUB_STUB = `server {
    listen 127.0.0.1:9999;
    location / { return 200 "hub $request_uri"; }
    location = /api/iidx/busy { return 503 "hub busy"; }
}
`

type Slot = 'a' | 'b'
type Answer = { status: number; headers: Record<string, string | string[] | undefined>; body: Buffer }

const [oldImage, newImage] = process.argv.slice(2)
const nginxImage = process.env.NGINX_IMAGE ?? 'nginx:stable'
const key = process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY
if (!oldImage || !newImage || !key) {
    throw new Error('NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=<두 이미지를 만든 키> bun docs/utils/deploy-check/check-deploy.ts <옛 이미지> <새 이미지>')
}

const problems: string[] = []
const check = (name: string, isOk: boolean, detail: unknown = '') => {
    process.stdout.write(`${isOk ? '통과' : '실패'}  ${name}${detail === '' ? '' : `  ${detail}`}\n`)
    if (!isOk) problems.push(name)
}

const folder = await mkdtemp(join(tmpdir(), 'deploy-check-'))
const staticRoot = join(folder, 'www/_next/static')
const resendCount = { value: 0 }
const agent = new Agent({ keepAlive: true, maxSockets: LOAD_WORKERS })

/** 놀고 있던 연결로 보낸 요청은 nginx 가 그 연결을 닫는 순간과 겹칠 수 있다. 브라우저처럼 한 번 다시 보낸다 */
const isClosedBeforeAnswer = (error: NodeJS.ErrnoException, isReused: boolean) => isReused && (error.code === 'ECONNRESET' || error.code === 'EPIPE')

const send = (host: string, path: string, options: { agent?: Agent; headers?: Record<string, string> } = {}) =>
    new Promise<Answer>((resolve, reject) => {
        const outgoing = request(
            {
                host: '127.0.0.1',
                port: PORT,
                servername: host,
                path,
                rejectUnauthorized: false,
                timeout: 40_000,
                ...options,
                headers: { ...options.headers, Host: host },
            },
            (response) => {
                const chunks: Buffer[] = []
                response.on('data', (chunk) => chunks.push(chunk))
                response.on('end', () => resolve({ status: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks) }))
                response.on('error', reject)
            },
        )
        outgoing.on('timeout', () => outgoing.destroy(new Error('시간 초과')))
        outgoing.on('error', (error) => {
            if (!isClosedBeforeAnswer(error, outgoing.reusedSocket)) return reject(error)
            resendCount.value += 1
            send(host, path, { ...options, agent: undefined }).then(resolve, reject)
        })
        outgoing.end()
    })

const listFiles = async (root: string) => {
    const entries = await readdir(root, { recursive: true, withFileTypes: true })
    return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1))
}

const copyStatic = async (image: string, target: string) => {
    const container = (await $`docker create ${image}`.text()).trim()
    await $`docker cp ${container}:/app/.next/static ${target}`.quiet()
    await $`docker rm ${container}`.quiet()
}

const exists = async (path: string) => (await stat(path).catch(() => undefined)) !== undefined

/** 이미 있는 파일은 시각만 새로 적는다. 방문자가 받고 있는 파일을 덮어쓰지 않고, 새 파일은 다 쓴 뒤에 제자리로 옮긴다 */
const addStatic = async (image: string) => {
    const staged = join(folder, 'www/staged')
    await copyStatic(image, staged)
    const now = new Date()
    for (const file of await listFiles(staged)) {
        const target = join(staticRoot, file)
        if (!(await exists(target))) {
            await mkdir(dirname(target), { recursive: true })
            await rename(join(staged, file), target)
        }
        await utimes(target, now, now)
    }
    await rm(staged, { recursive: true })
}

const pruneStatic = async () => {
    for (const file of await listFiles(staticRoot)) {
        const path = join(staticRoot, file)
        if (Date.now() - (await stat(path)).mtimeMs > STATIC_KEEP_MS) await rm(path)
    }
}

const writeUpstream = (slot: Slot) =>
    Bun.write(
        join(folder, 'state/app.upstream'),
        `upstream app {\n    server ${PREFIX}-${slot}:3000;\n    keepalive 32;\n    keepalive_timeout 60s;\n}\n`,
    )

const startNginx = async () => {
    const read = (name: string) => Bun.file(join(ROOT, 'deploy/nginx', name)).text()
    const toLocal = (text: string) => text.replaceAll('example\\.com', 'localhost').replaceAll('example.com', 'localhost')
    const app = toLocal(await read('app.example.conf'))
        .replace(/upstream app \{[^}]*\}/, 'include /etc/nginx/state/app.upstream;')
        .replace(
            /(map \$host \$app_is_open \{)[^}]*\}/,
            (_, head) =>
                `${head}\n default 0;\n${[...APP_HOSTS, ...HUB_HOSTS]
                    .filter((host) => host !== CLOSED_HOST)
                    .map((host) => ` ${host} 1;\n`)
                    .join('')}}`,
        )
        .replace('192.0.2.10 1;', '127.0.0.1 1;')
        .replace(/server_name localhost blog\.localhost[^;]*;/, `server_name ${APP_HOSTS.join(' ')};`)
        .replace(/rate=\d+r\/s/g, 'rate=5000r/s')
    await Bun.write(join(folder, 'conf.d/1-app.conf'), app)
    await Bun.write(join(folder, 'conf.d/2-hub-api.conf'), toLocal(await read('hub-api.example.conf')).replace(/rate=\d+r\/s/g, 'rate=5000r/s'))
    await Bun.write(join(folder, 'conf.d/3-hub-stub.conf'), HUB_STUB)
    for (const name of ['app-closed', 'app-locations', 'app-proxy', 'hub-api-proxy']) {
        await Bun.write(join(folder, `app/${name}.example.conf`), await read(`${name}.example.conf`))
    }
    await mkdir(join(folder, 'tls'))
    await $`openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost -keyout ${folder}/tls/localhost.key -out ${folder}/tls/localhost.pem`.quiet()
    const volumes = [
        [`${folder}/conf.d`, '/etc/nginx/conf.d'],
        [`${folder}/app`, '/etc/nginx/app'],
        [`${folder}/state`, '/etc/nginx/state'],
        [`${folder}/tls`, '/etc/nginx/tls'],
        [`${folder}/www`, '/var/www/gumyo-app'],
    ].flatMap(([from, to]) => ['--volume', `${from}:${to}:ro`])
    const options = ['--name', NGINX, '--network', NETWORK, '--publish', `127.0.0.1:${PORT}:443`, '--memory', '256m', '--tmpfs', '/var/cache/nginx']
    await $`docker run --detach ${options} ${volumes} ${nginxImage} nginx -g "daemon off;"`.quiet()
    const { exitCode } = await $`docker exec ${NGINX} nginx -t`.quiet().nothrow()
    if (exitCode !== 0) throw new Error(`nginx 가 뜨지 않는다\n${await $`docker logs ${NGINX} 2>&1`.text()}`)
}

const startApp = async (slot: Slot, image: string, serverKey: string) => {
    const name = `${PREFIX}-${slot}`
    await $`docker rm ${name}`.quiet().nothrow()
    const options = [
        ['--name', name, '--network', NETWORK, '--stop-timeout', '30', '--memory', '1g', '--memory-swap', '1g'],
        ['--read-only', '--tmpfs', '/tmp:size=64m', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true'],
        ['--volume', `${VOLUME}:/app/.next/cache/images`],
        ['--env', `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=${serverKey}`, '--env', 'HUB_API_URL=http://127.0.0.1:9'],
        ['--env', 'IIDX_DATABASE_URL=file:/tmp/iidx.db', '--env', 'IIDX_BETTER_AUTH_URL=https://iidx.localhost'],
        ['--env', 'IIDX_BETTER_AUTH_SECRET=not-a-secret-only-for-this-check-0000'],
    ].flat()
    await $`docker run --detach ${options} ${image}`.quiet()
    const startedAt = Date.now()
    while (Date.now() - startedAt < HEALTH_TIMEOUT_MS) {
        const { exitCode } =
            await $`docker exec ${name} node -e "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"`
                .quiet()
                .nothrow()
        if (exitCode === 0) return Date.now() - startedAt
        const state = (await $`docker inspect --format {{.State.Status}} ${name}`.text()).trim()
        if (state === 'exited') break
        await Bun.sleep(500)
    }
    return undefined
}

const listNginxWorkers = async () => (await $`docker exec ${NGINX} cat /proc/1/task/1/children`.text()).trim().split(' ')

/** reload 는 신호만 보내고 끝난다. 옛 worker 는 그 뒤에도 요청을 받아 옛 앱으로 보내므로 모두 끝난 뒤에 옛 앱을 멈춘다 */
const waitForWorkersToEnd = async (oldWorkers: readonly string[]) => {
    const startedAt = Date.now()
    while (Date.now() - startedAt < WORKER_TIMEOUT_MS) {
        const workers = await listNginxWorkers()
        if (!oldWorkers.some((worker) => workers.includes(worker))) break
        await Bun.sleep(200)
    }
    return Date.now() - startedAt
}

/** 새 것이 준비된 뒤에만 nginx 를 바꾼다. 준비되지 않으면 옛 것을 그대로 둔다 */
const deploy = async (from: { slot: Slot; image: string }, image: string, serverKey = key) => {
    const slot: Slot = from.slot === 'a' ? 'b' : 'a'
    await addStatic(from.image)
    await addStatic(image)
    await pruneStatic()
    const readyMs = await startApp(slot, image, serverKey)
    if (readyMs === undefined) {
        await $`docker stop ${PREFIX}-${slot}`.quiet()
        return { ...from, readyMs, drainMs: 0 }
    }
    const oldWorkers = await listNginxWorkers()
    await writeUpstream(slot)
    await $`docker exec ${NGINX} nginx -t`.quiet()
    await $`docker exec ${NGINX} nginx -s reload`.quiet()
    const { status } = await send('blog.localhost', '/api/health')
    if (status !== 200) throw new Error(`바꾼 뒤의 상태 확인이 ${status} 다`)
    const drainMs = await waitForWorkersToEnd(oldWorkers)
    await $`docker stop ${PREFIX}-${from.slot}`.quiet()
    return { slot, image, readyMs, drainMs }
}

const startLoad = (staticFiles: readonly string[]) => {
    const counts = new Map<string, number>()
    const state = { isRunning: true, slowestMs: 0 }
    const work = async () => {
        while (state.isRunning) {
            const [host, path] =
                randomInt(2) === 0
                    ? PAGES[randomInt(PAGES.length)]!
                    : (['badge.localhost', `/_next/static/${staticFiles[randomInt(staticFiles.length)]}`] as const)
            const startedAt = performance.now()
            const result = await send(host, path, { agent }).then(
                ({ status }) => String(status),
                (error) => error.code ?? error.message,
            )
            state.slowestMs = Math.max(state.slowestMs, performance.now() - startedAt)
            counts.set(result, (counts.get(result) ?? 0) + 1)
        }
    }
    const workers = Array.from({ length: LOAD_WORKERS }, work)
    return async () => {
        state.isRunning = false
        await Promise.all(workers)
        return {
            isFine: [...counts.keys()].every((result) => FINE_STATUSES.includes(result)),
            summary: `${JSON.stringify(Object.fromEntries(counts))} 가장 느린 것 ${Math.round(state.slowestMs)}ms, 다시 보낸 것 ${resendCount.value}개`,
        }
    }
}

const readAll = async (files: readonly string[]) => {
    const answers = new Map<string, Answer>()
    for (const file of files) answers.set(file, await send('badge.localhost', `/_next/static/${file}`, { agent }))
    return answers
}

const cleanUp = async () => {
    agent.destroy()
    await $`docker stop --time 5 ${NGINX} ${PREFIX}-a ${PREFIX}-b`.quiet().nothrow()
    await $`docker rm ${NGINX} ${PREFIX}-a ${PREFIX}-b`.quiet().nothrow()
    await $`docker network rm ${NETWORK}`.quiet().nothrow()
    await $`docker volume rm ${VOLUME}`.quiet().nothrow()
    await rm(folder, { recursive: true })
}

const checkNginx = async () => {
    const closed = await send(CLOSED_HOST, '/')
    check('닫은 도메인은 503 과 Retry-After', closed.status === 503 && closed.headers['retry-after'] === '60', closed.status)

    const expectations = [
        ['iidx.localhost', '/api/files/x?y=1', 200, 'hub /api/iidx/files/x?y=1'],
        ['trip.localhost', '/api/health', 200, 'hub /api/trip/health'],
        ['rbms.localhost', '/api/scores', 200, 'hub /api/rbms/scores'],
        ['rbms.localhost', '/tables/insane-1/header.json', 200, 'hub /api/rbms/tables/insane-1/header.json'],
        ['rbms.localhost', '/tables/insane-1/data.json?v=1', 200, 'hub /api/rbms/tables/insane-1/data.json'],
        ['lazy.localhost', '/api/packs', 200, 'hub /api/lazy/packs'],
        ['lazy.localhost', '/auth/github/callback?code=1', 200, 'hub /api/lazy/auth/github/callback?code=1'],
        ['iidx.localhost', '/api/busy', 503, 'hub busy'],
    ] as const
    for (const [host, path, status, body] of expectations) {
        const answer = await send(host, path)
        check(
            `${host}${path}`,
            answer.status === status && answer.body.toString() === body,
            `${answer.status} ${answer.body.toString().slice(0, 80)}`,
        )
    }
    const other = await send('lazy.localhost', '/missing')
    check('lazy 의 다른 주소는 JSON 404', other.status === 404 && String(other.headers['content-type']).startsWith('application/json'))
    const encoded = await send('badge.localhost', '/_next/static/..%2f..%2fx')
    check('인코딩한 정적 주소는 404', encoded.status === 404)
}

const run = async () => {
    const [oldFolder, newFolder] = [join(folder, 'old'), join(folder, 'new')]
    await copyStatic(oldImage, oldFolder)
    await copyStatic(newImage, newFolder)
    const [oldFiles, newFiles] = [await listFiles(oldFolder), new Set(await listFiles(newFolder))]
    const goneFiles = oldFiles.filter((file) => !newFiles.has(file))
    const hash = async (path: string) => Bun.hash(await Bun.file(path).bytes())
    const sharedFiles = oldFiles.filter((file) => newFiles.has(file))
    const changed = (
        await Promise.all(
            sharedFiles.map(async (file) => ((await hash(join(oldFolder, file))) === (await hash(join(newFolder, file))) ? [] : [file])),
        )
    ).flat()
    process.stdout.write(`옛 이미지의 정적 파일 ${oldFiles.length}개, 새 이미지에 없는 것 ${goneFiles.length}개\n`)
    check('비교할 옛 파일이 있다', goneFiles.length > 0)
    check('이름이 같은데 내용이 다른 파일이 없다', changed.length === 0, changed.join(' '))

    await $`docker network create ${NETWORK}`.quiet()
    await mkdir(staticRoot, { recursive: true })
    await addStatic(oldImage)
    const firstMs = await startApp('a', oldImage, key)
    check('옛 이미지가 뜬다', firstMs !== undefined, `${firstMs}ms`)
    await writeUpstream('a')
    await startNginx()
    await Bun.sleep(1000)
    await checkNginx()

    const before = await readAll(oldFiles)
    const expired = join(staticRoot, 'chunks/expired.js')
    await Bun.write(expired, '')
    await utimes(expired, new Date(Date.now() - STATIC_KEEP_MS - DAY_MS), new Date(Date.now() - STATIC_KEEP_MS - DAY_MS))
    const aged = new Date(Date.now() - STATIC_KEEP_MS - DAY_MS)
    for (const file of oldFiles) await utimes(join(staticRoot, file), aged, aged)

    const stopLoad = startLoad(oldFiles)
    await Bun.sleep(2000)
    const current = await deploy({ slot: 'a', image: oldImage }, newImage)
    check(
        '새 이미지로 바꿨다',
        current.slot === 'b' && current.image === newImage,
        `준비까지 ${current.readyMs}ms, 옛 worker 가 끝날 때까지 ${current.drainMs}ms`,
    )
    const memory = await $`docker stats --no-stream --format "{{.Name}} {{.MemUsage}}" ${NGINX} ${PREFIX}-b`.text()
    await Bun.sleep(2000)
    const load = await stopLoad()
    check('바꾸는 동안 실패한 요청이 없다', load.isFine, load.summary)
    process.stdout.write(memory)

    const missing = goneFiles[0]
    if (missing) {
        const direct =
            await $`docker exec ${PREFIX}-b node -e "fetch('http://127.0.0.1:3000/_next/static/${missing}').then((r) => console.log(r.status))"`.text()
        check('새 앱에는 옛 파일이 없다', direct.trim() === '404', direct.trim())
    }
    const after = await readAll(oldFiles)
    const broken = oldFiles.filter((file) => {
        const [was, is] = [before.get(file), after.get(file)]
        return is?.status !== 200 || !was?.body.equals(is.body) || !String(is.headers['cache-control']).includes('immutable')
    })
    check(
        '옛 화면의 정적 파일이 모두 그대로 열린다',
        broken.length === 0,
        `${oldFiles.length - broken.length}/${oldFiles.length} ${broken.slice(0, 5).join(' ')}`,
    )
    const untyped = oldFiles.filter((file) => String(after.get(file)?.headers['content-type']).startsWith('application/octet-stream'))
    check('형식을 모르는 정적 파일이 없다', untyped.length === 0, untyped.slice(0, 5).join(' '))
    check('30일이 지난 파일은 지웠다', !(await exists(expired)))

    const failed = await deploy(current, oldImage, btoa('0'.repeat(32)))
    check('준비되지 않은 이미지로는 바꾸지 않는다', failed.slot === current.slot && failed.readyMs === undefined)
    check('실패한 뒤에도 앞의 것이 답한다', (await send('badge.localhost', '/')).status === 200)

    const stopRollbackLoad = startLoad(oldFiles)
    const rolledBack = await deploy(current, oldImage)
    const rollbackLoad = await stopRollbackLoad()
    check('되돌리는 동안 실패한 요청이 없다', rolledBack.image === oldImage && rollbackLoad.isFine, rollbackLoad.summary)
}

await run().finally(cleanUp)
if (problems.length > 0) {
    process.stdout.write(`실패 ${problems.length}개\n`)
    process.exit(1)
}
