import { launchBrowser } from '../../local-hub/browser'
import {
    createRecorder,
    getBox,
    getStyle,
    isNear,
    listBoxes,
    listRequests,
    measure,
    parseArguments,
    readTheme,
    runChecks,
    waitFor,
    walkFocus,
} from '../lib.mjs'
import { ABOUT_DETAILS, HOME_FEATURES } from '../../../../src/shared/calendar/constants/marketing'
import {
    AI_INLINE_MIN_WIDTH,
    AI_PANEL_WIDTH,
    createScene,
    openAiPanel,
    press,
    readFocus,
    readMatrix,
    REGIONS,
    SELECTORS,
    SIDEBAR_MIN_WIDTH,
    TEXT,
} from './lib.mjs'
import { askAi } from './screens.mjs'

const { names, pick } = readMatrix(parseArguments(process.argv.slice(2)))
const browser = await launchBrowser()
const recorder = createRecorder()
const scene = createScene({ browser, record: recorder.record })

const { ai, common, header, login, marketing } = TEXT
const AI = SELECTORS.aiPanel
const HANDLE = `${AI} [role=separator]`
const BUBBLE = `${AI} [data-slot=ai-chat-message]`
const MODEL_BAR = `${AI} [data-slot=ai-chat-model-bar]`
const ALERT = `${AI} [role=alert]`
const STREAM_PATH = '/api/ai/completions/stream'
const REFRESH_PATH = '/models/refresh'
const PANEL_LIMITS = { min: 320, max: 640 }
const HOME = { path: '/', isSignedIn: false }
const ABOUT = { path: '/about', isSignedIn: false }
const LOGIN = { path: '/login', isSignedIn: false, ready: 'main button' }

const getSheetWidth = (width) => (width < 640 ? width : 448)
const listQuestions = (context) => listRequests(context, { method: 'POST', path: STREAM_PATH })
const getSend = (page) => page.locator(AI).getByRole('button', { name: ai.send, exact: true })
const getSelect = (page, name) => page.locator(MODEL_BAR).getByRole('combobox', { name, exact: true })
const isClosed = (page) => waitFor(async () => (await page.locator(AI).count()) === 0, { timeout: 2000 })

const ask = async (page, question) => {
    await page.locator(SELECTORS.aiInput).fill(question)
    await page.keyboard.press('Enter')
}

const checkStyle = async (page, check) => {
    const { panelOverflow, radius, weight, shadow, doubleBorders, brightInDark, darkInLight } = await measure(page, { regions: REGIONS })
    const found = Object.entries({ panelOverflow, radius, weight, shadow, doubleBorders, brightInDark, darkInLight }).filter(
        ([, items]) => items.length > 0,
    )
    check('모양 규칙을 지킨다', found.length === 0, found.map(([name, items]) => `${name}: ${items.slice(0, 2).join(' | ')}`).join(' || '))
}

const checkAnswer = async (page, check) => {
    const answer = await page
        .locator(BUBBLE)
        .last()
        .evaluate((bubble) => {
            const count = (selector) => bubble.querySelectorAll(selector).length
            return {
                counts: ['h2', 'table', 'pre', 'li', 'blockquote', 'strong'].map(count),
                text: bubble.textContent,
                overflow: bubble.scrollWidth - bubble.clientWidth,
                right: bubble.getBoundingClientRect().right,
            }
        })
    const panel = await getBox(page, AI)
    check('답변의 마크다운이 요소로 그려진다', answer.counts.every((count) => count > 0) && !/##|\*\*|```|\| ---/.test(answer.text), answer.counts)
    check('표와 코드가 말풍선을 넘지 않는다', answer.overflow <= 1 && answer.right <= panel.right - 11, {
        overflow: answer.overflow,
        right: answer.right,
        panel: panel.right,
    })
}

const checkGrid = async (page, count, columns, check) => {
    const cells = await listBoxes(page, 'main section ul > li, main ul:has(h2) > li')
    const uniqueCells = [...new Map(cells.map((cell) => [`${cell.x} ${cell.y}`, cell])).values()]
    const starts = new Set(uniqueCells.map(({ x }) => Math.round(x)))
    check(
        `기능 ${count}개가 ${columns}열로 놓인다`,
        uniqueCells.length === count && starts.size === columns,
        `${uniqueCells.length}개 ${starts.size}열`,
    )
    const gaps = uniqueCells.flatMap((cell) =>
        uniqueCells
            .filter((next) => isNear(next.y, cell.y) && next.x > cell.x)
            .map((next) => next.x - cell.right)
            .toSorted((a, b) => a - b)
            .slice(0, 1),
    )
    check(
        '칸 사이에 1px 보다 넓은 틈이 없다',
        gaps.every((gap) => gap > -0.1 && gap <= 1.1),
        gaps,
    )
}

const checkHeader = async (page, width, check) => {
    const box = await getBox(page, SELECTORS.header)
    check('머리말의 높이가 맞는다', isNear(box.height, width < SIDEBAR_MIN_WIDTH ? 40 : 44), `${box.height}`)
}

const CHECKS = {
    aiInline: async () => {
        for (const size of pick([1280, 1920])) {
            await scene({ name: 'ai-inline', ...size }, async ({ page, width, check, shoot }) => {
                await openAiPanel(page)
                const [panel, main, headerBox, bar] = await Promise.all(
                    [AI, SELECTORS.main, SELECTORS.header, MODEL_BAR].map((selector) => getBox(page, selector)),
                )
                check(
                    '패널이 본문 오른쪽에 400px 로 붙는다',
                    isNear(panel.width, AI_PANEL_WIDTH) && isNear(panel.right, width) && isNear(panel.x, main.right),
                    panel,
                )
                check(
                    '패널이 머리말 아래부터 끝까지 닿는다',
                    isNear(panel.y, headerBox.bottom) && isNear(panel.bottom, page.viewportSize().height),
                    panel,
                )
                check('모델 막대가 36px 다', isNear(bar.height, 36), `${bar.height}`)
                await checkStyle(page, check)
                await shoot()

                const resize = async (x) => {
                    const handle = await getBox(page, HANDLE)
                    await page.mouse.move(handle.x + 0.5, 400)
                    await page.mouse.down()
                    await page.mouse.move(x, 400, { steps: 8 })
                    await page.mouse.up()
                    return (await getBox(page, AI)).width
                }
                const widths = [await resize(width - 500), await resize(5), await resize(width - 100)]
                check(
                    '끌면 폭이 바뀌고 320 과 640 에서 멈춘다',
                    [500, PANEL_LIMITS.max, PANEL_LIMITS.min].every((expected, index) => isNear(widths[index], expected, 1.5)),
                    widths,
                )
                await page.locator(HANDLE).focus()
                await page.keyboard.press('ArrowLeft')
                check(
                    '방향키로도 폭이 바뀐다',
                    isNear((await getBox(page, AI)).width, PANEL_LIMITS.min + 16),
                    await page.locator(HANDLE).getAttribute('aria-valuenow'),
                )
                await press(page, AI, common.close)
                check('닫으면 초점이 격자로 간다', (await isClosed(page)) && (await readFocus(page)).isGrid, await readFocus(page))
            })
        }
    },

    aiSheet: async () => {
        for (const size of pick([380, 768, 1024])) {
            await scene({ name: 'ai-sheet', ...size }, async ({ page, width, check, shoot }) => {
                const before = await getBox(page, SELECTORS.grid)
                await openAiPanel(page)
                const panel = await getBox(page, AI)
                check(
                    '좁은 창에서는 오른쪽에 덮이고 격자는 그대로다',
                    isNear(panel.right, width) &&
                        isNear(panel.width, getSheetWidth(width)) &&
                        isNear((await getBox(page, SELECTORS.grid)).width, before.width),
                    panel,
                )
                check('폭을 바꾸는 손잡이가 없다', (await page.locator(HANDLE).count()) === 0)
                check('초점이 창 안에 있다', await page.locator(AI).evaluate((element) => element.contains(document.activeElement)))
                await checkStyle(page, check)
                await shoot()
                await page.locator(SELECTORS.aiInput).fill('적던 질문')
                await page.keyboard.press('Escape')
                check(
                    'Esc 로 닫히고 초점이 AI 버튼에 온다',
                    (await isClosed(page)) && (await readFocus(page)).label === ai.title,
                    await readFocus(page),
                )
                await openAiPanel(page)
                check('다시 열어도 적던 질문이 남는다', (await page.locator(SELECTORS.aiInput).inputValue()) === '적던 질문')
                await press(page, AI, common.close)
                check('닫기 버튼으로 닫힌다', await isClosed(page))
            })
        }
        await scene({ name: 'ai-boundary', width: AI_INLINE_MIN_WIDTH }, async ({ page, check }) => {
            await askAi(page)
            await page.setViewportSize({ width: AI_INLINE_MIN_WIDTH - 10, height: 800 })
            await page.waitForTimeout(500)
            const isSheet = (await page.locator(SELECTORS.sheet).count()) === 1
            check('창을 좁히면 덮는 창이 되고 대화가 남는다', isSheet && (await page.locator(BUBBLE).count()) === 2, { isSheet })
            await page.setViewportSize({ width: AI_INLINE_MIN_WIDTH + 20, height: 800 })
            await page.waitForTimeout(500)
            check(
                '다시 넓히면 옆으로 돌아오고 가림막이 없다',
                (await page.locator(`aside${AI}`).count()) === 1 &&
                    (await page.locator(SELECTORS.overlay).count()) === 0 &&
                    (await page.locator(BUBBLE).count()) === 2,
            )
        })
    },

    aiModels: async () => {
        for (const size of pick([380, 1280], ['dark'])) {
            await scene({ name: 'ai-models', ...size }, async ({ page, context, check, shoot }) => {
                await openAiPanel(page)
                const readModel = () => getSelect(page, ai.model).evaluate((select) => select.selectedOptions[0].textContent)
                await waitFor(async () => (await readModel()) === 'Mock Large')
                check(
                    '제공자와 첫 모델이 골라져 있다',
                    (await getSelect(page, ai.provider).inputValue()) === 'anthropic' && (await readModel()) === 'Mock Large',
                )
                await getSelect(page, ai.provider).selectOption('codex')
                await waitFor(async () => (await readModel()) === 'Mock Code')
                check('제공자를 바꾸면 그쪽의 첫 모델이 된다', (await readModel()) === 'Mock Code', await readModel())
                await getSelect(page, ai.provider).selectOption('anthropic')
                await waitFor(async () => (await readModel()) === 'Mock Large')
                await getSelect(page, ai.model).selectOption('mock-long-name')
                const overflow = await page.locator(MODEL_BAR).evaluate((bar) => bar.scrollWidth - bar.clientWidth)
                check('이름이 긴 모델도 막대를 넘지 않는다', overflow <= 0, `${overflow}`)
                await shoot()
                await press(page, MODEL_BAR, ai.refreshModels)
                await waitFor(async () => (await listRequests(context, { method: 'POST', path: REFRESH_PATH })).length > 0)
                check('목록 갱신을 한 번 보낸다', (await listRequests(context, { method: 'POST', path: REFRESH_PATH })).length === 1)
            })
        }
        await scene({ name: 'ai-no-models', width: 1280, cookies: { mock_empty: 'ai-models' } }, async ({ page, context, check, shoot }) => {
            await openAiPanel(page)
            await page.locator(ALERT).getByText(ai.noModel).waitFor()
            await ask(page, '보내지 못하는 질문')
            await page.waitForTimeout(400)
            check(
                '모델이 없으면 보내지 않고 질문을 남긴다',
                (await listQuestions(context)).length === 0 &&
                    (await page.locator(SELECTORS.aiInput).inputValue()) !== '' &&
                    (await getSend(page).isDisabled()),
            )
            await shoot()
        })
    },

    aiChat: async () => {
        for (const size of pick([380, 1024, 1280])) {
            await scene({ name: 'ai-chat', ...size }, async ({ page, context, check, shoot }) => {
                await openAiPanel(page)
                check(
                    '처음에는 안내가 있고 보낼 수 없다',
                    (await page.locator(AI).getByText(ai.description).first().isVisible()) && (await getSend(page).isDisabled()),
                )
                await ask(page, '이번 달 일정을 요약해 줘')
                await page.getByText('컨텍스트에 없는 일정은').waitFor()
                await waitFor(async () => (await getSend(page).count()) === 1)
                await page.waitForTimeout(300)
                const [question, answer] = await listBoxes(page, BUBBLE)
                check('질문은 오른쪽, 답변은 왼쪽에 있다', question.right > answer.right - 1 && question.x > answer.x, { question, answer })
                check(
                    '질문을 한 번 보내고 칸을 비운다',
                    (await listQuestions(context)).length === 1 && (await page.locator(SELECTORS.aiInput).inputValue()) === '',
                )
                const [{ body }] = await listQuestions(context)
                check('일정을 함께 보낸다', JSON.stringify(body.messages).includes('치과 예약'), Object.keys(body))
                await checkAnswer(page, check)
                const gap = await page.locator(`${AI} [role=log]`).evaluate((list) => list.scrollHeight - list.scrollTop - list.clientHeight)
                check('목록이 끝까지 내려가 있다', gap <= 2, `${gap}`)
                await checkStyle(page, check)
                await shoot()
            })
        }
    },

    aiAnswering: async () => {
        await scene({ name: 'ai-streaming', width: 1280, cookies: { mock_stream_delay: 150 } }, async ({ page, context, check, shoot }) => {
            await openAiPanel(page)
            await ask(page, '긴 답변')
            const stop = page.locator(AI).getByRole('button', { name: ai.stop, exact: true })
            await stop.waitFor()
            await waitFor(async () => (await page.locator(BUBBLE).count()) === 2)
            const readLength = async () => (await page.locator(BUBBLE).last().innerText()).length
            const lengths = [await readLength()]
            await ask(page, '도중에 보낸 질문')
            await page.waitForTimeout(900)
            lengths.push(await readLength())
            check('답변이 조금씩 늘어난다', lengths[1] > lengths[0], lengths)
            check('답하는 동안에는 보내지 않는다', (await listQuestions(context)).length === 1)
            await shoot()
            await stop.click()
            await page.waitForTimeout(400)
            const stopped = await readLength()
            await page.waitForTimeout(700)
            check(
                '멈추면 받은 데까지만 남고 오류가 없다',
                (await readLength()) === stopped && (await getSend(page).count()) === 1 && (await page.locator(ALERT).count()) === 0,
                `${stopped}`,
            )
        })
        await scene(
            { name: 'ai-thinking', width: 1280, cookies: { mock_delay: 1500, mock_delay_on: 'ai-stream' } },
            async ({ page, check, shoot }) => {
                await openAiPanel(page)
                await ask(page, '늦은 답변')
                await page.locator(AI).getByText(ai.messages.pending).waitFor()
                check('답이 오기 전에는 생각하는 중이라고 나온다', true)
                await shoot()
            },
        )
        for (const { name, bubbles, ...options } of [
            { name: 'ai-stream', bubbles: 1, allowStatus: [500] },
            { name: 'ai-stream-mid', bubbles: 2 },
        ]) {
            for (const size of pick([380, 1280], ['dark'])) {
                await scene(
                    { ...options, name: `failed-${name}`, ...size, cookies: { mock_fail: name } },
                    async ({ page, context, check, shoot }) => {
                        await openAiPanel(page)
                        await ask(page, '실패하는 질문')
                        const alert = page.locator(ALERT)
                        await alert.getByText(ai.responseError).waitFor()
                        check('실패를 알리고 받은 데까지 남긴다', (await page.locator(BUBBLE).count()) === bubbles, await alert.innerText())
                        await shoot()
                        await context.clearCookies({ name: 'better-auth.mock_fail' })
                        await alert.getByRole('button', { name: ai.resend }).click()
                        await page.getByText('컨텍스트에 없는 일정은').waitFor()
                        check('다시 보내면 답이 오고 질문이 겹치지 않는다', (await page.locator(BUBBLE).count()) === 2 && (await alert.count()) === 0)
                    },
                )
            }
        }
    },

    aiSafety: async () => {
        await scene({ name: 'ai-html', width: 1280, cookies: { mock_ai_reply: 'html' } }, async ({ page, context, check, shoot }) => {
            await openAiPanel(page)
            await ask(page, 'HTML 이 섞인 답변')
            await page.getByText('HTML 답변 끝').waitFor()
            await page.waitForTimeout(500)
            const answer = await page
                .locator(BUBBLE)
                .last()
                .evaluate((bubble) => ({
                    loaded: bubble.querySelectorAll('script, img, iframe, object, embed, video, audio, [src], [srcset]').length,
                    handlers: [...bubble.querySelectorAll('*')]
                        .flatMap(({ attributes }) => [...attributes])
                        .filter(({ name }) => name.startsWith('on')).length,
                    links: [...bubble.querySelectorAll('a[href]')]
                        .map((link) => link.getAttribute('href'))
                        .filter((href) => !/^(?:https?:|#)/.test(href)),
                    hasRun: window.__qaPwned !== undefined,
                }))
            check(
                'HTML, 실행되는 속성, 위험한 주소가 요소가 되지 않는다',
                answer.loaded === 0 && answer.handlers === 0 && answer.links.length === 0 && !answer.hasRun,
                answer,
            )
            check('그림 주소로 요청이 나가지 않는다', context.qa.blocked.length === 0, context.qa.blocked)
            await shoot()
        })
    },

    aiInput: async () => {
        await scene({ name: 'ai-input', width: 1280 }, async ({ page, context, check, shoot }) => {
            await openAiPanel(page)
            const input = page.locator(SELECTORS.aiInput)
            await input.pressSequentially('첫째')
            await page.keyboard.press('Shift+Enter')
            await input.pressSequentially('둘째 d')
            check(
                'Shift+Enter 는 줄을 바꾸고 d 는 테마를 바꾸지 않는다',
                (await input.inputValue()) === '첫째\n둘째 d' && (await readTheme(page)).name === 'dark',
            )
            await input.evaluate((element) =>
                element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })),
            )
            await page.waitForTimeout(300)
            check('한글을 조합하는 Enter 는 보내지 않는다', (await listQuestions(context)).length === 0)
            await input.fill('   ')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(300)
            check('빈칸만 있으면 보내지 않는다', (await listQuestions(context)).length === 0)
            await input.fill(`${'A'.repeat(220)} https://example.com/${'verylongpath'.repeat(12)}`)
            await getSend(page).click()
            await page.getByText('컨텍스트에 없는 일정은').waitFor()
            const [question] = await listBoxes(page, BUBBLE)
            const panel = await getBox(page, AI)
            const overflow = await page.locator(`${AI} [role=log]`).evaluate((list) => list.scrollWidth - list.clientWidth)
            check('긴 주소가 줄을 바꾸고 옆으로 넘치지 않는다', overflow <= 0 && question.width <= panel.width * 0.85, {
                overflow,
                width: question.width,
            })
            await shoot()
        })
    },

    theme: async () => {
        for (const theme of ['dark', 'light']) {
            await scene({ name: 'system-theme', width: 1280, theme, ...LOGIN, storage: { theme: 'system' } }, async ({ page, check }) => {
                check('시스템 테마를 따른다', (await readTheme(page)).name === theme, await readTheme(page))
                const next = theme === 'dark' ? 'light' : 'dark'
                await page.emulateMedia({ colorScheme: next })
                await page.waitForTimeout(400)
                check('시스템이 바뀌면 바로 따라간다', (await readTheme(page)).name === next)
            })
        }
    },

    font: async () => {
        for (const options of [{ path: '/calendar' }, HOME, LOGIN]) {
            await scene({ name: `font${options.path.replace('/', '-')}`, width: 1280, ...options }, async ({ page, check }) => {
                const style = await getStyle(page, 'body', ['fontFamily', 'fontSize', 'fontVariantNumeric'])
                const token = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sp-font-sans'))
                const getFirst = (fonts) => fonts.split(',')[0].replaceAll(/["']/g, '').trim()
                check(
                    '본문이 Sharpening 의 글꼴과 너비가 같은 숫자를 쓴다',
                    getFirst(style.fontFamily) === getFirst(token) && style.fontVariantNumeric.includes('tabular-nums'),
                    style,
                )
            })
        }
    },

    home: async () => {
        for (const size of pick()) {
            await scene({ name: 'home', ...size, ...HOME }, async ({ page, width, check, shoot }) => {
                await checkHeader(page, width, check)
                await checkGrid(page, HOME_FEATURES.length, width >= 640 ? 3 : 1, check)
                const buttons = await listBoxes(page, '[data-slot=landing-hero] a')
                const isStacked = buttons[1].y > buttons[0].bottom - 1
                check(
                    '버튼 둘이 좁은 창에서만 쌓인다',
                    buttons.length === 2 && isStacked === width < 640,
                    buttons.map(({ x, y }) => [x, y]),
                )
                const footer = await getBox(page, 'footer')
                check('바닥글이 창의 아래 또는 그 밑에 있다', footer.bottom >= page.viewportSize().height - 0.6, `${footer.bottom}`)
                await checkStyle(page, check)
                await shoot(undefined, { fullPage: true })
            })
        }
    },

    homeLinks: async () => {
        const open = async (page, container, name) => {
            await page.locator(container).getByRole('link', { name, exact: true }).click()
        }
        await scene({ name: 'home-links', width: 1280, ...HOME }, async ({ page, check }) => {
            const stops = await walkFocus(page, 6)
            check(
                'Tab 이 멈추는 곳마다 선이 하나다',
                stops.every(({ isVisible, lines }) => isVisible && lines === 1),
                stops.map(({ label, lines }) => `${label}:${lines}`),
            )
            await open(page, 'main', marketing.learnMore)
            await page.waitForURL('**/about')
            check(
                '소개 화면에서 소개가 지금 화면으로 표시된다',
                (await page.locator(SELECTORS.header).getByRole('link', { name: header.about, exact: true }).getAttribute('aria-current')) === 'page',
            )
            await page.goBack()
            await page.waitForURL(({ pathname }) => pathname === '/')
            await open(page, 'main', marketing.startFree)
            await page.waitForURL('**/login')
            check('로그인 전에는 시작 버튼이 로그인으로 간다', true)
        })
        await scene({ name: 'home-signed-in', width: 1280, path: '/' }, async ({ page, check }) => {
            await page.locator('main a[href="/calendar"]').waitFor()
            await open(page, 'main', marketing.startFree)
            await page.waitForURL('**/calendar')
            check('로그인한 뒤에는 시작 버튼이 달력으로 간다', true)
        })
    },

    about: async () => {
        for (const size of pick()) {
            await scene({ name: 'about', ...size, ...ABOUT }, async ({ page, width, check, shoot }) => {
                await checkHeader(page, width, check)
                const columns =
                    [
                        [1024, 3],
                        [640, 2],
                    ].find(([minWidth]) => width >= minWidth)?.[1] ?? 1
                await checkGrid(page, ABOUT_DETAILS.length, columns, check)
                const start = page.locator('[data-slot=landing-cta]').getByRole('link', { name: marketing.startFree })
                check('마지막 구역의 버튼이 로그인으로 간다', (await start.getAttribute('href')) === '/login')
                await checkStyle(page, check)
                await shoot(undefined, { fullPage: true })
            })
        }
        await scene({ name: 'about-scroll', width: 380, height: 300, ...ABOUT }, async ({ page, check }) => {
            await page.mouse.move(190, 300)
            await page.mouse.wheel(0, 700)
            const top = page.getByRole('button', { name: common.goToTop })
            await top.waitFor()
            await top.click()
            await waitFor(() => page.evaluate(() => window.scrollY === 0))
            check('내리면 나온 맨 위로 버튼이 처음으로 올린다', await page.evaluate(() => window.scrollY === 0))
        })
    },

    login: async () => {
        for (const size of pick()) {
            await scene({ name: 'login', ...size, ...LOGIN }, async ({ page, width, check, shoot }) => {
                await checkHeader(page, width, check)
                const labels = Object.values(login.panel.providers)
                const buttons = (await listBoxes(page, 'main button')).filter(({ label }) => labels.includes(label))
                check(
                    '로그인 버튼 둘의 크기가 같다',
                    buttons.length === labels.length && isNear(buttons[0].height, buttons[1].height),
                    buttons.map(({ width: cell, height }) => `${cell}x${height}`),
                )
                check('제목이 하나다', (await page.getByRole('heading', { level: 1, name: login.panel.title }).count()) === 1)
                await checkStyle(page, check)
                await shoot()
            })
        }
        await scene({ name: 'login-buttons', width: 1280, ...LOGIN, path: '/login?next=%2Fcalendar' }, async ({ page, check }) => {
            for (const [provider, label] of Object.entries(login.panel.providers)) {
                const request = page.waitForRequest(/sign-in\/social/)
                await page.locator('main').getByRole('button', { name: label }).click()
                const body = (await request).postDataJSON()
                check(`${provider} 로그인을 달력으로 돌아오게 보낸다`, body.provider === provider && body.callbackURL.endsWith('/calendar'), body)
                await page.reload()
                await page.locator('main button').first().waitFor()
                await page.waitForTimeout(500)
            }
        })
        await scene(
            { name: 'login-failed', width: 380, ...LOGIN, path: '/login?error=access_denied&provider=github' },
            async ({ page, check, shoot }) => {
                const alert = page.locator('main [role=alert]')
                check('돌아온 오류를 한국어로 알린다', (await alert.innerText()).includes(login.panel.signInFailed), await alert.innerText())
                await shoot()
            },
        )
    },
}

await runChecks(CHECKS, { names, recorder })
await browser.close()
