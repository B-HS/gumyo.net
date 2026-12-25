import { isDesktop } from './lib.mjs'

export const MESSAGE_IDS = { thread: 1001, longSubject: 1002, rich: 1003, wide: 1004, text: 1005, noSubject: 1006 }
export const ACCOUNT_IDS = { gmail: 11, naver: 12, imap: 13 }

const desktopOnly = (width) => isDesktop(width)
const mobileOnly = (width) => !isDesktop(width)

const LIST_ROW = 'main [data-index="0"]'
const DETAIL_IFRAME = 'section[aria-label="메일 상세"] iframe'
const AI_INPUT = 'textarea[aria-label="메일 내용에 대해 물어보세요"]'

const openAiPanel = async (page) => {
    await page.getByRole('button', { name: 'AI 어시스턴트' }).first().click()
    await page.waitForSelector(AI_INPUT, { state: 'visible', timeout: 20000 })
    await page.waitForFunction((selector) => !document.querySelector(selector)?.disabled, AI_INPUT, { timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(500)
}

/**
 * Screen catalog. Each entry: path, optional session (default 'user'; null = logged out), cookies, storage (localStorage),
 * widths (filter), ready (selector waited after load), prepare (interaction), allowStatus (expected HTTP error statuses),
 * networkTimeout / settleMs (wait tuning), isMail (shell assertions apply).
 */
export const SCREENS = [
    { name: 'login', path: '/ko/login', session: null, ready: 'main section button', isMail: false },
    { name: 'mail', path: '/ko/mail', ready: LIST_ROW, isMail: true },
    { name: 'mail-selected', path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.rich}`, ready: DETAIL_IFRAME, settleMs: 900, isMail: true },
    { name: 'thread', path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.thread}`, ready: '[data-thread-item]', settleMs: 900, isMail: true },
    { name: 'detail-wide', path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.wide}`, ready: DETAIL_IFRAME, settleMs: 900, isMail: true },
    { name: 'detail-text', path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.text}`, ready: 'section[aria-label="메일 상세"] pre', isMail: true },
    {
        name: 'view-bottom',
        path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.rich}`,
        storage: { 'mail-view-mode': 'bottom' },
        widths: desktopOnly,
        ready: DETAIL_IFRAME,
        settleMs: 900,
        isMail: true,
    },
    { name: 'view-list', path: '/ko/mail?accountId=11', storage: { 'mail-view-mode': 'list' }, widths: desktopOnly, ready: LIST_ROW, isMail: true },
    {
        name: 'sidebar-collapsed',
        path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.rich}`,
        storage: { 'mail-sidebar-collapsed': 'true' },
        widths: desktopOnly,
        ready: DETAIL_IFRAME,
        settleMs: 900,
        isMail: true,
    },
    {
        name: 'reorder',
        path: '/ko/mail?accountId=11',
        widths: desktopOnly,
        ready: LIST_ROW,
        isMail: true,
        prepare: async (page) => {
            await page.getByRole('button', { name: '계정 순서 편집' }).click()
            await page.waitForSelector('[aria-label$="순서 변경"]', { timeout: 10000 })
            const viewport = page.viewportSize()
            await page.mouse.move(Math.round(viewport.width * 0.8), Math.round(viewport.height * 0.9))
            await page.waitForTimeout(400)
        },
    },
    {
        name: 'selection',
        path: '/ko/mail?accountId=11',
        ready: LIST_ROW,
        isMail: true,
        prepare: async (page) => {
            await page.getByRole('checkbox', { name: '전체 선택' }).first().click()
            await page.waitForTimeout(400)
        },
    },
    {
        name: 'search',
        path: `/ko/mail?accountId=11&q=${encodeURIComponent('회의 from:minji has:attachment after:2026-11-01')}`,
        ready: LIST_ROW,
        isMail: true,
    },
    {
        name: 'compose',
        path: '/ko/mail?accountId=11',
        ready: LIST_ROW,
        isMail: true,
        prepare: async (page) => {
            await page.getByRole('button', { name: '새 메일' }).first().click()
            await page.waitForSelector('[role=dialog] .tiptap, [role=dialog] [contenteditable=true]', { timeout: 15000 })
            await page.waitForTimeout(500)
        },
    },
    {
        name: 'reply',
        path: `/ko/mail?accountId=11&messageId=${MESSAGE_IDS.rich}`,
        ready: DETAIL_IFRAME,
        isMail: true,
        prepare: async (page) => {
            await page.locator('section[aria-label="메일 상세"] > div.border-t button:text-is("답장")').first().click()
            await page.waitForSelector('section[aria-label="메일 상세"] .tiptap, section[aria-label="메일 상세"] [contenteditable=true]', {
                timeout: 15000,
            })
            await page.waitForTimeout(600)
        },
    },
    {
        name: 'ai-empty',
        path: '/ko/mail?accountId=11',
        ready: LIST_ROW,
        isMail: true,
        prepare: openAiPanel,
    },
    {
        name: 'ai-chat',
        path: '/ko/mail?accountId=11',
        ready: LIST_ROW,
        isMail: true,
        prepare: async (page) => {
            await openAiPanel(page)
            await page.locator(AI_INPUT).fill('이 폴더의 최근 메일을 표로 요약해 줘')
            await page.locator(AI_INPUT).press('Enter')
            await page.getByText('인용 블록도 확인합니다').first().waitFor({ timeout: 20000 })
            await page.waitForTimeout(800)
        },
    },
    { name: 'settings', path: '/ko/mail/settings', ready: 'main', settleMs: 600, isMail: false },
    {
        name: 'mobile-sheet',
        path: '/ko/mail?accountId=11',
        widths: mobileOnly,
        ready: LIST_ROW,
        isMail: true,
        prepare: async (page) => {
            await page.getByRole('button', { name: '사이드바 열기' }).click()
            await page.waitForSelector('[data-slot=sheet-content]', { timeout: 10000 })
            await page.waitForTimeout(600)
        },
    },
    { name: 'no-accounts', path: '/ko/mail', cookies: { mock_accounts: '0' }, ready: 'main', settleMs: 800, isMail: true },
    {
        name: 'list-loading',
        path: '/ko/mail?accountId=11',
        cookies: { mock_delay: '60000', mock_delay_on: 'messages' },
        ready: 'main [role=status]',
        networkTimeout: 2500,
        settleMs: 500,
        isMail: true,
    },
    {
        name: 'list-error',
        path: '/ko/mail?accountId=11',
        cookies: { mock_fail: 'messages' },
        ready: 'main [role=alert]',
        allowStatus: [500],
        settleMs: 500,
        readyTimeout: 25000,
        isMail: true,
    },
    { name: 'list-empty', path: '/ko/mail?accountId=11', cookies: { mock_empty: 'messages' }, ready: 'main :is([data-slot=empty], [data-slot=empty-state])', isMail: true },
]

export const screenByName = (name) => SCREENS.find((screen) => screen.name === name)
export const screenAppliesTo = (screen, width) => !screen.widths || screen.widths(width)
