import { launchBrowser } from '../../local-hub/browser'
import {
    clearSwitches,
    createRecorder,
    getBox,
    getOrigin,
    getOutputPath,
    getStyle,
    isInWindow,
    isNear,
    listBoxes,
    listRequests,
    measure,
    openContext,
    parseArguments,
    readTheme,
    runChecks,
    setTheme,
    settle,
    waitFor,
    walkFocus,
} from '../lib.mjs'
import {
    AI_INLINE_MIN_WIDTH,
    countBars,
    createScene,
    getGroupRow,
    getMonth,
    getMonthTitle,
    getToday,
    GROUP_COUNT,
    listFieldErrors,
    openAiPanel,
    openMenu,
    press,
    pressSave,
    readFocus,
    readMatrix,
    readTitle,
    REGIONS,
    SELECTORS,
    SIDEBAR_MIN_WIDTH,
    SIDEBAR_WIDTH,
    SITE,
    TEXT,
} from './lib.mjs'

const { names, pick } = readMatrix(parseArguments(process.argv.slice(2)))
const browser = await launchBrowser()
const recorder = createRecorder()
const scene = createScene({ browser, record: recorder.record })

const { common, event: eventText, export: exportText, grid, group: groupText, search, sidebar } = TEXT
const GROUPS_PATH = '/api/calendar/groups'
const SUBSCRIPTION_PATH = '/api/calendar/subscription'
const NOT_IN_MENU = '[data-slot=calendar-mini-month]'
const LOADING_DELAY_MS = 2500

const getHeaderHeight = (width) => (width < SIDEBAR_MIN_WIDTH ? 40 : 44)

const waitForRequest = async (context, method, path) => {
    await waitFor(async () => (await listRequests(context, { method, path })).length > 0)
    return (await listRequests(context, { method, path })).at(-1)
}

const openGroupMenu = async (page, id, menu) => {
    await getGroupRow(page, id, menu).click({ button: 'right' })
    await page.locator(SELECTORS.menu).waitFor()
    await page.waitForTimeout(250)
}

const readMiniTitle = (page, menu = SELECTORS.sidebar) => page.locator(`${menu} ${NOT_IN_MENU} span`).first().innerText()

const CHECKS = {
    header: async () => {
        for (const size of pick()) {
            await scene({ name: 'header', ...size }, async ({ page, width, check, shoot }) => {
                const header = await getBox(page, SELECTORS.header)
                check('머리말의 높이가 맞는다', isNear(header.height, getHeaderHeight(width)), `${header.height}px`)
                const cells = (await listBoxes(page, `${SELECTORS.header} :is(button, a)`)).toSorted((a, b) => a.x - b.x)
                check(
                    '칸이 한 줄에 같은 높이로 놓인다',
                    cells.every(({ y, height }) => isNear(y, 0) && isNear(height, header.height - 1)),
                    cells.map(({ label, width: cell, height }) => `${label} ${cell}x${height}`),
                )
                check(
                    '칸이 겹치거나 창을 벗어나지 않는다',
                    cells.every((cell, index) => cell.right <= width + 0.6 && (index === 0 || cell.x >= cells[index - 1].right - 0.6)),
                )
                const title = await page
                    .locator(`${SELECTORS.title} > span`)
                    .first()
                    .evaluate((text) => text.scrollWidth - text.clientWidth)
                check('달 이름이 잘리지 않는다', title <= 0 && (await readTitle(page)) === getMonthTitle(), await readTitle(page))
                await shoot(undefined, { clip: { x: 0, y: 0, width, height: 100 } })
            })
        }
    },

    lines: async () => {
        for (const size of pick([768, 1024, 1280, 1920])) {
            await scene({ name: 'lines', ...size }, async ({ page, width, check, shoot }) => {
                if (width >= AI_INLINE_MIN_WIDTH) await openAiPanel(page)
                const [brand, side, main, weekdays, miniBar, aiBar] = await Promise.all(
                    [
                        `${SELECTORS.header} [data-slot=brand-link]`,
                        SELECTORS.sidebar,
                        SELECTORS.main,
                        SELECTORS.weekdayRow,
                        `${SELECTORS.miniMonth} > div`,
                        `${SELECTORS.aiPanel} [data-slot=overlay-bar]`,
                    ].map((selector) => getBox(page, selector)),
                )
                check(
                    '이름, 사이드바, 본문이 같은 세로선에서 만난다',
                    isNear(brand.right, SIDEBAR_WIDTH) && isNear(side.right, SIDEBAR_WIDTH) && isNear(main.x, SIDEBAR_WIDTH),
                    [brand.right, side.right, main.x],
                )
                const bottoms = [miniBar, weekdays, ...(aiBar ? [aiBar] : [])].map(({ bottom }) => bottom)
                check(
                    '작은 달력, 요일 줄, AI 머리가 같은 가로선에서 끝난다',
                    bottoms.every((bottom) => isNear(bottom, 84)),
                    bottoms,
                )
                await shoot()
            })
        }
    },

    miniMonth: async () => {
        for (const size of pick([768, 1280], ['dark'])) {
            await scene({ name: 'mini-month', ...size }, async ({ page, check }) => {
                const day = String(Number(getToday().slice(8)))
                const marked = await page
                    .locator(`${SELECTORS.miniMonth} span`)
                    .evaluateAll((spans) =>
                        spans.filter((span) => getComputedStyle(span).backgroundColor !== 'rgba(0, 0, 0, 0)').map((span) => span.textContent),
                    )
                check('작은 달력에 오늘만 표시된다', marked.join() === day, marked)

                const readTitles = async () => [await readMiniTitle(page), await readTitle(page)]
                const moveAndCheck = async (label, selector, offset) => {
                    await page.locator(selector).click()
                    await page.waitForTimeout(500)
                    const titles = await readTitles()
                    check(
                        label,
                        titles.every((title) => title === getMonthTitle(offset)),
                        titles,
                    )
                }
                await moveAndCheck('작은 달력의 다음 달이 모두를 옮긴다', `${SELECTORS.miniMonth} button[aria-label="${grid.nextMonth}"]`, 1)
                const date = `${getMonth(1).slice(0, 8)}15`
                check('격자도 다음 달을 그린다', (await page.locator(`[role=gridcell][data-date="${date}"]`).count()) === 1, date)
                await moveAndCheck('머리말의 이전 달이 모두를 옮긴다', SELECTORS.previousMonth, 0)
                await moveAndCheck('작은 달력의 이전 달이 모두를 옮긴다', `${SELECTORS.miniMonth} button[aria-label="${grid.previousMonth}"]`, -1)
                await moveAndCheck('오늘 버튼이 이번 달로 돌아온다', SELECTORS.today, 0)
            })
        }
    },

    groups: async () => {
        for (const size of pick([768, 1280])) {
            await scene({ name: 'groups', ...size }, async ({ page, context, check, shoot }) => {
                const rows = await page.locator(`${SELECTORS.sidebar} label:has([data-group-id])`).evaluateAll((labels) =>
                    labels.map((label) => {
                        const name = [...label.querySelectorAll(':scope > span')].at(-1)
                        const swatch = getComputedStyle(label.querySelector('[data-slot=color-swatch]')).backgroundColor
                        return {
                            name: name.textContent,
                            height: label.getBoundingClientRect().height,
                            isCut: name.scrollWidth > name.clientWidth,
                            overflow: label.scrollWidth - label.clientWidth,
                            hasColor: swatch !== 'rgba(0, 0, 0, 0)',
                        }
                    }),
                )
                check(
                    '그룹이 모두 같은 높이로 나온다',
                    rows.length === GROUP_COUNT && rows.every(({ height }) => isNear(height, 36)),
                    rows.map(({ height }) => height),
                )
                const longest = rows.toSorted((a, b) => b.name.length - a.name.length)[0]
                check('긴 이름은 줄이고 줄을 넘지 않는다', longest.isCut && rows.every(({ overflow }) => overflow <= 0), longest)
                check(
                    '모든 그룹에 색이 보인다',
                    rows.every(({ hasColor }) => hasColor),
                )
                check(
                    '숨긴 그룹은 꺼져 있고 일정도 없다',
                    (await getGroupRow(page, 'grp-hidden').getAttribute('aria-checked')) === 'false' &&
                        (await countBars(page, '숨긴 그룹 일정 B')) === 0,
                )
                await shoot()

                await getGroupRow(page, 'grp-sports').click()
                await waitFor(async () => (await countBars(page, '러닝 모임')) === 0)
                const patched = await waitForRequest(context, 'PATCH', `${GROUPS_PATH}/grp-sports`)
                check(
                    '그룹을 끄면 일정이 사라지고 저장된다',
                    (await countBars(page, '러닝 모임')) === 0 && patched?.body.isVisible === false,
                    patched?.body,
                )
                await getGroupRow(page, 'grp-hidden').focus()
                await page.keyboard.press('Space')
                await waitFor(async () => (await countBars(page, '숨긴 그룹 일정 B')) > 0)
                check(
                    'Space 로 켜면 일정이 나오고 초점이 남는다',
                    (await countBars(page, '숨긴 그룹 일정 B')) > 0 && (await readFocus(page)).groupId === 'grp-hidden',
                    await readFocus(page),
                )
            })
        }
    },

    groupForm: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'group-form', ...size }, async ({ page, context, check, shoot }) => {
                const menu = await openMenu(page)
                await press(page, menu, groupText.create)
                await page.locator(SELECTORS.dialog).waitFor()
                await page.waitForTimeout(300)
                const form = page.locator(SELECTORS.dialog)
                const checked = await form.getByRole('radio', { checked: true }).getAttribute('aria-label')
                check(
                    '새 그룹 창이 이름 칸에 초점을 두고 열린다',
                    isInWindow(page, await getBox(page, SELECTORS.dialog)) &&
                        (await form.getByRole('textbox').evaluate((input) => input === document.activeElement)) &&
                        checked === '파랑',
                    checked,
                )
                await pressSave(page, SELECTORS.dialog)
                const errors = await listFieldErrors(page, SELECTORS.dialog)
                check(
                    '이름이 비면 알리고 보내지 않는다',
                    errors.length === 1 &&
                        errors[0].label === groupText.fields.name &&
                        (await listRequests(context, { method: 'POST', path: GROUPS_PATH })).length === 0,
                    errors,
                )
                await form.getByRole('textbox').fill('새로 만든 그룹')
                await form.getByRole('radio', { name: '분홍' }).click()
                await shoot()
                await pressSave(page, SELECTORS.dialog)
                const posted = await waitForRequest(context, 'POST', GROUPS_PATH)
                await page.waitForTimeout(600)
                check(
                    '적은 값을 보내고 줄이 생긴다',
                    posted?.body.name === '새로 만든 그룹' &&
                        posted.body.color === 'bg-pink-500' &&
                        (await page.locator(menu).getByText('새로 만든 그룹').count()) === 1,
                    posted?.body,
                )
                check(
                    '닫으면 초점이 추가 버튼으로 돌아온다',
                    (await form.count()) === 0 && (await readFocus(page)).label === groupText.create,
                    await readFocus(page),
                )

                await openGroupMenu(page, 'grp-hobby', menu)
                check('그룹 메뉴가 창 안에 있다', isInWindow(page, await getBox(page, SELECTORS.menu)), await getBox(page, SELECTORS.menu))
                await press(page, SELECTORS.menu, groupText.edit, 'menuitem')
                await page.locator(SELECTORS.dialog).waitFor()
                check('수정 창에 지금 이름이 있다', (await form.getByRole('textbox').inputValue()) === '취미')
                await form.getByRole('textbox').fill('취미 수정')
                await pressSave(page, SELECTORS.dialog)
                const patched = await waitForRequest(context, 'PATCH', `${GROUPS_PATH}/grp-hobby`)
                await page.waitForTimeout(500)
                check(
                    '수정을 보내고 초점이 그 줄로 돌아온다',
                    patched?.body.name === '취미 수정' && (await readFocus(page)).groupId === 'grp-hobby',
                    await readFocus(page),
                )
            })
        }
    },

    groupDelete: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'group-delete', ...size }, async ({ page, context, check, shoot }) => {
                const menu = await openMenu(page)
                const listDeletes = () => listRequests(context, { method: 'DELETE', path: GROUPS_PATH })
                await openGroupMenu(page, 'grp-empty', menu)
                await press(page, SELECTORS.menu, groupText.delete, 'menuitem')
                await page.locator(SELECTORS.confirm).waitFor()
                check('일정이 없는 그룹은 옮길 곳을 묻지 않는다', (await page.locator(SELECTORS.confirm).getByRole('combobox').count()) === 0)
                await press(page, SELECTORS.confirm, common.cancel)
                check(
                    '취소하면 보내지 않고 초점이 그 줄로 돌아온다',
                    (await listDeletes()).length === 0 && (await readFocus(page)).groupId === 'grp-empty',
                    await readFocus(page),
                )

                await getGroupRow(page, 'grp-sports', menu).focus()
                await page.keyboard.press('Delete')
                const confirm = page.locator(SELECTORS.confirm)
                await confirm.getByRole('combobox').click()
                await page.getByRole('option', { name: '공부' }).click()
                await page.waitForTimeout(300)
                check(
                    '옮길 곳을 고르는 창이 창 안에 있다',
                    isInWindow(page, await getBox(page, SELECTORS.confirm)),
                    await getBox(page, SELECTORS.confirm),
                )
                await shoot()
                await press(page, SELECTORS.confirm, common.delete)
                await waitFor(async () => (await listDeletes()).length > 0)
                const [deleted] = await listDeletes()
                await waitFor(async () => (await getGroupRow(page, 'grp-sports', menu).count()) === 0)
                check('고른 그룹으로 옮기며 지운다', deleted?.search === '?moveTo=grp-study' && deleted.status === 204, deleted)
                check(
                    '줄이 없어지고 일정은 남는다',
                    (await getGroupRow(page, 'grp-sports', menu).count()) === 0 && (await countBars(page, '러닝 모임')) === 1,
                )
                check('초점이 추가 버튼으로 간다', (await readFocus(page)).label === groupText.create, await readFocus(page))
            })
        }
    },

    exportSection: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'export', ...size }, async ({ page, width, check, shoot }) => {
                const menu = await openMenu(page)
                const section = width < SIDEBAR_MIN_WIDTH ? SELECTORS.sheetExportSection : SELECTORS.exportSection
                const box = await getBox(page, section)
                check('내보내기가 메뉴의 맨 아래에 있다', isNear(box.bottom, page.viewportSize().height, 1), box)
                const buttons = await listBoxes(page, `${section} :is(button, a)`)
                check(
                    '버튼 둘의 크기가 같다',
                    buttons.length === 2 && isNear(buttons[0].width, buttons[1].width) && isNear(buttons[0].height, buttons[1].height),
                    buttons.map(({ label, width: cell, height }) => `${label} ${cell}x${height}`),
                )
                const link = page.locator(section).getByRole('link', { name: exportText.downloadIcs })
                check(
                    'ICS 는 파일로 내려받는 주소다',
                    /\.ics$/.test(await link.getAttribute('href')) && (await link.getAttribute('download')) === 'calendar.ics',
                )

                await press(page, menu, exportText.saveCaldavProfile)
                await page.locator(SELECTORS.dialog).waitFor()
                await page.waitForTimeout(300)
                const isOnTop = await page.locator(SELECTORS.dialog).evaluate((dialog) => {
                    const { left, top, width: dialogWidth } = dialog.getBoundingClientRect()
                    return dialog.contains(document.elementFromPoint(left + dialogWidth / 2, top + 24)) && dialog.contains(document.activeElement)
                })
                check(
                    'CalDAV 창이 맨 위에 창 안으로 열린다',
                    isOnTop && isInWindow(page, await getBox(page, SELECTORS.dialog)),
                    await getBox(page, SELECTORS.dialog),
                )
                await shoot('caldav')
                await page.keyboard.press('Escape')
                await page.waitForTimeout(500)
                check(
                    'Esc 는 그 창만 닫고 초점이 버튼으로 돌아온다',
                    (await page.locator(SELECTORS.dialog).count()) === 0 && (await readFocus(page)).label === exportText.saveCaldavProfile,
                    await readFocus(page),
                )
            })
        }
        const states = [
            {
                name: 'export-inactive',
                cookies: { mock_subscription: 'inactive' },
                label: '꺼진 구독을 알리고 버튼을 막는다',
                text: exportText.disabled,
                buttons: 2,
            },
            {
                name: 'export-failed',
                cookies: { mock_fail: 'subscription' },
                allowStatus: [500],
                label: '구독을 읽지 못하면 다시 시도할 수 있다',
                text: exportText.loadError,
                buttons: 0,
            },
        ]
        for (const { label, text, buttons, ...state } of states) {
            await scene({ width: 1280, ...state }, async ({ page, check, shoot }) => {
                const section = page.locator(SELECTORS.exportSection)
                await section.getByText(text).waitFor()
                check(label, (await section.locator('button:disabled').count()) === buttons, await section.innerText())
                await shoot()
            })
        }
        await scene(
            { name: 'export-created', width: 1280, cookies: { mock_empty: 'subscription' }, allowStatus: [404] },
            async ({ page, context, check }) => {
                await page.locator(SELECTORS.exportSection).getByRole('link').waitFor()
                const created = await listRequests(context, { method: 'POST', path: SUBSCRIPTION_PATH })
                check('구독이 없으면 하나만 만든다', created.length === 1, `${created.length}`)
            },
        )
    },

    shortWindow: async () => {
        for (const height of [600, 400]) {
            await scene({ name: 'short', width: 1280, height }, async ({ page, check, shoot }) => {
                const lastGroup = page.locator(`${SELECTORS.sidebar} [data-group-id]`).last()
                await lastGroup.scrollIntoViewIfNeeded()
                check('마지막 그룹까지 내려갈 수 있다', isInWindow(page, (await listBoxes(page, `${SELECTORS.sidebar} [data-group-id]`)).at(-1)))
                await page.locator(SELECTORS.exportSection).getByRole('link').scrollIntoViewIfNeeded()
                check(
                    '내보내기까지 내려갈 수 있다',
                    isInWindow(page, await getBox(page, `${SELECTORS.exportSection} a`)),
                    await getBox(page, `${SELECTORS.exportSection} a`),
                )
                await press(page, SELECTORS.sidebar, exportText.saveCaldavProfile)
                const save = page.locator(SELECTORS.dialog).getByRole('button', { name: exportText.caldavProfile.save, exact: true })
                await save.waitFor()
                await page.waitForTimeout(300)
                const { y, height: buttonHeight } = await save.boundingBox()
                check('낮은 창에서도 CalDAV 의 저장 버튼이 보인다', y >= 0 && y + buttonHeight <= height, `${y}`)
                await shoot()
            })
        }
    },

    sheet: async () => {
        for (const size of pick([380])) {
            await scene({ name: 'sheet', ...size }, async ({ page, check, shoot }) => {
                const isClosed = () => waitFor(async () => (await page.locator(SELECTORS.sheet).count()) === 0, { timeout: 2000 })
                await openMenu(page)
                const [box, menu] = [await getBox(page, SELECTORS.sheet), await getBox(page, SELECTORS.sheetMenu)]
                check(
                    '메뉴가 왼쪽에 288px 로 꽉 차게 열린다',
                    isNear(box.x, 0) &&
                        isNear(box.width, 288) &&
                        isNear(box.bottom, page.viewportSize().height) &&
                        isNear(menu.bottom, box.bottom, 1),
                    { box, menu },
                )
                check(
                    '작은 달력, 그룹, 내보내기가 모두 있다',
                    (await page.locator(`${SELECTORS.sheet} ${SELECTORS.groupRow}`).count()) === GROUP_COUNT &&
                        (await page.locator(SELECTORS.sheetExportSection).count()) === 1,
                )
                await shoot()

                const stops = await walkFocus(page, 9)
                check(
                    'Tab 이 메뉴 밖으로 나가지 않고 선이 하나다',
                    stops.every(({ isInOverlay, isVisible, lines }) => isInOverlay && (!isVisible || lines === 1)),
                    stops.map(({ label, lines }) => `${label}:${lines}`),
                )
                await press(page, SELECTORS.sheet, grid.nextMonth)
                check(
                    '메뉴에서 달을 옮겨도 열려 있고 머리말이 바뀐다',
                    (await readTitle(page)) === getMonthTitle(1) && (await page.locator(SELECTORS.sheet).count()) === 1,
                    await readTitle(page),
                )

                await press(page, SELECTORS.sheet, common.close)
                check(
                    '닫기 버튼으로 닫히고 초점이 메뉴 버튼에 온다',
                    (await isClosed()) && (await readFocus(page)).label === sidebar.open,
                    await readFocus(page),
                )
                await openMenu(page)
                await page.keyboard.press('Escape')
                check('Esc 로 닫힌다', await isClosed())
                await openMenu(page)
                await page.mouse.click(340, 400)
                check('바깥을 누르면 닫힌다', await isClosed())
                await openMenu(page)
                await page.setViewportSize({ width: 900, height: 800 })
                check(
                    '창을 넓히면 메뉴와 가림막이 함께 없어진다',
                    (await isClosed()) &&
                        (await page.locator(SELECTORS.overlay).count()) === 0 &&
                        (await page.locator(SELECTORS.sidebar).isVisible()),
                )
            })
        }
    },

    boundaries: async () => {
        for (const width of [767, 768, 1023, 1024, 1279, 1280]) {
            await scene({ name: 'boundary', width }, async ({ page, check }) => {
                const isWide = width >= SIDEBAR_MIN_WIDTH
                const [hasSidebar, hasButton] = [
                    await page.locator(SELECTORS.sidebar).isVisible(),
                    await page.locator(SELECTORS.openMenu).isVisible(),
                ]
                check('사이드바는 768 부터 보인다', hasSidebar === isWide && hasButton === !isWide, { hasSidebar, hasButton })
                await openAiPanel(page)
                const isInSheet = (await page.locator(SELECTORS.sheet).count()) === 1
                check('AI 는 1280 부터 본문 옆에 놓인다', isInSheet === width < AI_INLINE_MIN_WIDTH, { isInSheet })
            })
        }
    },

    search: async () => {
        for (const size of pick([380, 1280])) {
            await scene({ name: 'search', ...size }, async ({ page, check, shoot }) => {
                await press(page, await openMenu(page), search.title)
                const input = page.getByRole('searchbox')
                await input.waitFor()
                await page.waitForTimeout(500)
                check('검색이 입력칸에 초점을 두고 열린다', await input.evaluate((element) => element === document.activeElement))
                await input.fill('없는 일정 이름')
                await page.getByText(search.empty).waitFor()
                await input.fill('회의')
                const results = page.getByRole('list', { name: search.title })
                await results.waitFor()
                await settle(page)
                check('찾은 일정이 나온다', (await results.getByRole('button', { name: '매주 회의' }).count()) === 1, await results.innerText())
                await shoot()
                await results.getByRole('button', { name: '매주 회의' }).click()
                await page.locator(`${SELECTORS.popover}[aria-label="매주 회의"]`).waitFor()
                await page.waitForTimeout(400)
                check(
                    '고르면 그 날의 상세가 창 안에 열린다',
                    (await page.locator(SELECTORS.sheet).count()) === 0 && isInWindow(page, await getBox(page, SELECTORS.popover)),
                    await getBox(page, SELECTORS.popover),
                )
            })
        }
    },

    aiToggle: async () => {
        for (const size of pick([1280])) {
            await scene({ name: 'ai-toggle', ...size }, async ({ page, check }) => {
                const toggle = page.locator(SELECTORS.aiToggle)
                const read = async () => ({
                    pressed: await toggle.getAttribute('aria-pressed'),
                    ...(await getStyle(page, SELECTORS.aiToggle, ['backgroundColor', 'color'])),
                })
                const closed = await read()
                await openAiPanel(page)
                await page.mouse.move(600, 400)
                await page.waitForTimeout(300)
                const opened = await read()
                check(
                    '켜면 색이 바뀌고 눌린 상태가 된다',
                    closed.pressed === 'false' && opened.pressed === 'true' && closed.backgroundColor !== opened.backgroundColor,
                    { closed, opened },
                )
                await toggle.click()
                await page.waitForTimeout(300)
                check(
                    '다시 누르면 닫힌다',
                    (await page.locator(SELECTORS.aiPanel).count()) === 0 && (await toggle.getAttribute('aria-pressed')) === 'false',
                )
            })
        }
        for (const cookies of [{ mock_empty: 'ai-providers' }, { mock_ai_status: 'reauth_required' }, { mock_ai_status: 'disabled' }]) {
            await scene({ name: `ai-off-${Object.values(cookies)[0]}`, width: 1280, cookies }, async ({ page, check }) => {
                check('쓸 수 있는 AI 가 없으면 버튼도 없다', (await page.locator(SELECTORS.aiToggle).count()) === 0)
            })
        }
    },

    loading: async () => {
        for (const { width, theme } of pick([380, 1280])) {
            const context = await openContext(browser, SITE, {
                width,
                theme,
                cookies: { mock_delay: LOADING_DELAY_MS, mock_delay_on: 'events,groups' },
            })
            const page = await context.newPage()
            const id = `loading-${width}-${theme}`
            const readEdges = () =>
                page.evaluate(() => {
                    const weekdays = document.querySelector('[role=row]') ?? document.querySelector('[aria-busy=true] .grid-cols-7')
                    const { left, bottom, width: gridWidth } = weekdays.getBoundingClientRect()
                    return { header: document.querySelector('header').getBoundingClientRect().bottom, left, bottom, gridWidth }
                })
            await page.goto(`${getOrigin(SITE)}/calendar`, { waitUntil: 'commit' })
            await page.locator('[data-slot=skeleton]').first().waitFor()
            await page.waitForTimeout(400)
            const isLoading = (await page.locator(SELECTORS.grid).count()) === 0
            const before = await readEdges()
            await page.screenshot({ path: getOutputPath(SITE, `${id}.png`) })
            await page.locator(SELECTORS.bar).first().waitFor()
            await settle(page)
            const after = await readEdges()
            recorder.record(id, '불러오는 동안 뼈대가 먼저 나온다', isLoading)
            recorder.record(
                id,
                '뼈대와 달력의 자리가 같다',
                Object.keys(before).every((name) => isNear(before[name], after[name], 1)),
                { before, after },
            )
            await context.close()
        }
    },

    failure: async () => {
        const failures = [{ mock_fail: 'events' }, { mock_fail: 'groups' }]
        for (const { width, theme } of pick([380, 1280])) {
            for (const cookies of failures) {
                const options = {
                    name: `failure-${cookies.mock_fail}`,
                    width,
                    theme,
                    cookies,
                    ready: '[role=alert] h1',
                    allowStatus: [500],
                    expectedErrors: [/mock failure/],
                }
                await scene(options, async ({ page, context, check, shoot }) => {
                    const alert = page.locator('main [role=alert]')
                    const text = await alert.innerText()
                    check(
                        '읽지 못하면 한국어 오류와 다시 시도가 나온다',
                        text.includes(common.dataLoadError) && (await alert.getByRole('button', { name: common.retry }).count()) === 1,
                        text,
                    )
                    check('안쪽 오류 문구를 보이지 않는다', !/mock failure|MOCK_FAIL|digest/i.test(await page.locator('body').innerText()))
                    await shoot()
                    await clearSwitches(context, ['mock_fail'])
                    await alert.getByRole('button', { name: common.retry }).click()
                    await page.locator(SELECTORS.bar).first().waitFor()
                    check('다시 시도하면 달력이 그려진다', (await alert.count()) === 0)
                })
            }
        }
        await scene(
            { name: 'signed-out-later', width: 380, ready: 'main button', cookies: { mock_unauth: 'events' }, allowStatus: [401] },
            async ({ page, check }) => {
                check('로그인이 풀렸으면 로그인 화면으로 간다', new URL(page.url()).pathname === '/login', page.url())
            },
        )
        await scene({ name: 'month-failure', width: 1280, allowStatus: [500] }, async ({ page, context, check, shoot }) => {
            await context.addCookies([{ name: 'better-auth.mock_fail', value: 'events', domain: `.${SITE.id}.localhost`, path: '/' }])
            await page.locator(SELECTORS.nextMonth).click()
            await page.getByText(grid.monthLoadError).waitFor()
            check('다음 달만 읽지 못하면 격자를 남기고 알린다', (await page.locator(SELECTORS.grid).count()) === 1)
            await shoot()
            await clearSwitches(context, ['mock_fail'])
            await press(page, SELECTORS.main, common.retry)
            await waitFor(async () => (await page.getByText(grid.monthLoadError).count()) === 0)
            check('다시 시도하면 알림이 없어진다', (await page.getByText(grid.monthLoadError).count()) === 0)
        })
        for (const width of [380, 1280]) {
            await scene({ name: 'empty', width, ready: SELECTORS.grid, cookies: { mock_empty: 'events,groups' } }, async ({ page, check, shoot }) => {
                const menu = await openMenu(page)
                check(
                    '일정과 그룹이 없어도 그려진다',
                    (await page.locator(SELECTORS.bar).count()) === 0 && (await page.locator(`${menu} [data-group-id]`).count()) === 0,
                )
                await press(page, menu, groupText.create)
                check('그룹이 없어도 만들 수 있다', await page.locator(SELECTORS.dialog).isVisible())
                await shoot()
            })
        }
    },

    focusAndTouch: async () => {
        for (const size of pick([1280])) {
            await scene({ name: 'tab', ...size }, async ({ page, check }) => {
                const stops = await walkFocus(page, 14)
                const wrong = stops.filter(({ isVisible, lines }) => isVisible && lines !== 1)
                check(
                    'Tab 이 멈추는 곳마다 선이 하나다',
                    wrong.length === 0,
                    (wrong.length > 0 ? wrong : stops).map(({ label, lines }) => `${label}:${lines}`),
                )
            })
        }
        for (const width of [380, 1280]) {
            await scene({ name: 'touch', width, coarse: true }, async ({ page, check }) => {
                const menu = await openMenu(page)
                const boxes = await listBoxes(page, `${menu} :is(button:not([role=checkbox]), a), ${SELECTORS.header} button`)
                const small = boxes.filter(({ width: cell, height }) => cell < 28 || height < 28)
                check(
                    '손가락으로 누르는 칸이 28px 이상이다',
                    small.length === 0,
                    small.map(({ label, width: cell, height }) => `${label} ${cell}x${height}`),
                )
            })
        }
    },

    theme: async () => {
        await scene({ name: 'theme', width: 1280 }, async ({ page, check }) => {
            const read = async () => [
                (await readTheme(page)).name,
                (await getStyle(page, SELECTORS.header, ['backgroundColor'])).backgroundColor,
                (await getStyle(page, SELECTORS.sidebar, ['backgroundColor'])).backgroundColor,
            ]
            const dark = await read()
            await page.keyboard.press('d')
            await page.keyboard.press('d')
            await page.waitForTimeout(500)
            const light = await read()
            check(
                'd 를 두 번 누르면 어두운 테마에서 시스템을 거쳐 밝은 테마가 된다',
                dark[0] === 'dark' && light[0] === 'light' && dark.every((value, index) => value !== light[index]),
                { dark, light },
            )
            await setTheme(page, 'dark')
            await page.locator(SELECTORS.grid).focus()
            await page.keyboard.press('Enter')
            await page.locator(SELECTORS.dialog).getByRole('textbox', { name: eventText.fields.title }).pressSequentially('d')
            check('입력칸의 d 는 테마를 바꾸지 않는다', (await readTheme(page)).name === 'dark')
        })
    },

    style: async () => {
        for (const size of pick()) {
            await scene({ name: 'style', ...size }, async ({ page, check, shoot }) => {
                const {
                    header: _header,
                    theme: _theme,
                    docOverflow: _overflow,
                    docScrollHeight: _height,
                    textClipped,
                    overlayRadius: _overlay,
                    ...rules
                } = await measure(page, { regions: REGIONS })
                Object.entries(rules).forEach(([name, found]) => check(`모양 규칙: ${name}`, found.length === 0, found.slice(0, 3).join(' | ')))
                if (textClipped.length > 0) check('짧은 글자가 잘린 곳', null, textClipped.slice(0, 3).join(' | '))
                await shoot()
            })
        }
    },
}

await runChecks(CHECKS, { names, recorder })
await browser.close()
