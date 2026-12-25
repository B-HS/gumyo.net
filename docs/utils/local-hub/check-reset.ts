import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { getSessionToken, HUB_SESSION_COOKIE, signCookie } from './accounts'
import { run } from './commands'
import { APP_SIDES, createSlot, readSlotNumber } from './slot'

const SITE = 'blog'
const STACK = resolve(import.meta.dir, 'stack.ts')
const TITLE = '초기화를 확인하는 글'
const OK = 200
const NOT_FOUND = 404
const POST = { title: TITLE, description: '본문', categoryId: 1, isPublished: true }
const USAGE = '사용법: bun --no-env-file docs/utils/local-hub/check-reset.ts --slot <번호> [--side old|new]'

const createdSchema = z.object({ data: z.object({ postId: z.number() }) })

const { values } = parseArgs({ args: Bun.argv.slice(2), options: { slot: { type: 'string' }, side: { type: 'string', default: 'old' } } })

const readSide = () => {
    const side = APP_SIDES.find((candidate) => candidate === values.side)
    if (side === undefined) throw new Error(USAGE)
    return side
}

const side = readSide()
const slot = createSlot(readSlotNumber(values.slot), SITE)
const origin = slot.origins[side]

const environment = Object.fromEntries(Object.entries(process.env).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])))

const runStack = async (...args: string[]) => run(['bun', '--no-env-file', STACK, ...args, '--slot', String(slot.number)], { environment })

const start = async () => runStack('start', SITE, ...APP_SIDES.flatMap((name) => [`--${name}`, name === side ? 'start' : 'off']))

const publish = async () => {
    const response = await fetch(`${slot.origins.hub}/api/blog/posts`, {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json', 'cookie': `${HUB_SESSION_COOKIE}=${signCookie(getSessionToken('admin'))}` },
        body: JSON.stringify(POST),
    })
    return createdSchema.parse(await response.json()).data.postId
}

const expectPost = async (postId: number, status: number) => {
    const [article, list] = await Promise.all([`/article/${postId}`, '/article'].map(async (path) => fetch(`${origin}${path}`)))
    if (article === undefined || list === undefined) throw new Error('글을 열지 못했다')
    const isListed = (await list.text()).includes(TITLE)
    console.log(`글 ${article.status}, 목록에 ${isListed ? '있다' : '없다'}`)
    if (article.status !== status || isListed !== (status === OK))
        throw new Error(`글은 ${status}, 목록에는 ${status === OK ? '있어야' : '없어야'} 한다`)
}

try {
    await start()
    const postId = await publish()
    await expectPost(postId, OK)
    await runStack('stop')
    await start()
    await expectPost(postId, NOT_FOUND)
    console.log('다시 시작하니 처음 자료로 돌아왔다')
} finally {
    await runStack('stop')
}
