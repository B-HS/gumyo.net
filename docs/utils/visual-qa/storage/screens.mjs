import { clearSwitches } from '../lib.mjs'
import { inLocale, mockApi, TEXT as MESSAGES } from './lib.mjs'

/** Below 768px one tap opens a folder and a double click does nothing. */
export const TOUCH_LAYOUT_MAX_WIDTH = 767
export const isTouchLayout = (width) => width <= TOUCH_LAYOUT_MAX_WIDTH
/** The tree is an `aside` from md (768px); below that it lives in a left Sheet opened by the first sub-bar cell. */
export const hasTreeSidebar = (width) => width >= 768
/** The detail is a rail on the right from 1024px and a sheet below. */
export const hasDetailRail = (width) => width >= 1024
/** Content column width under which the selection cells replace the view cells (`@2xl/content` = 42rem). */
export const NARROW_CONTENT_MAX = 672
/** Gap between the two clicks of a human double click (the app's DOUBLE_CLICK_GAP_MS is 250). */
export const HUMAN_DOUBLE_CLICK_INTERVAL_MS = 120

export const ASSET = { image: 'hero-banner.png', pdf: 'invoice-2026-11.pdf', video: 'demo-recording.mp4' }
export const FOLDER = { project: '프로젝트', nested: '2026 리디자인', deepest: '시안 v3 (최종)', docs: '문서', empty: '빈 폴더' }
export const SELECTED_ROWS = [FOLDER.docs, ASSET.image, ASSET.pdf]
/** Extra nested folders created under 시안 v3 (최종) for the breadcrumb depth 6 + Japanese screen (mixed scripts, long names). */
export const DEEP_FOLDERS = ['第4階層 デザインレビュー資料一式', '5단계 Archive of approved assets', '第6階層 最終版']

/** Visible text and accessible names. */
export const TEXT = {
    newFolder: MESSAGES.newFolder,
    newFolderTitle: MESSAGES.newFolderTitle,
    rename: MESSAGES.rename,
    delete: MESSAGES.delete,
    preview: MESSAGES.preview,
    detailTitle: MESSAGES.detailTitle,
    loadError: MESSAGES.loadError,
    retry: MESSAGES.retry,
    deleting: MESSAGES.deletingLabel,
    deselect: MESSAGES.deselect,
    filterImages: MESSAGES.filterImages,
    login: /GitHub/,
}

const startsWith = (text) => new RegExp(`^${text}`)
const NAMES = {
    gridView: startsWith(MESSAGES.gridView),
    listView: startsWith(MESSAGES.listView),
    treeSheet: startsWith(MESSAGES.openFolderTree),
    userMenu: startsWith(MESSAGES.accountMenuLabel.split(',')[0]),
    language: startsWith(MESSAGES.languageLabel.split(':')[0]),
    sort: startsWith(MESSAGES.sort),
    filter: startsWith(MESSAGES.filter),
    deleteAction: new RegExp(`^${MESSAGES.delete}$`),
}
const FILTER_LABEL = MESSAGES.filterLabel.replace('{kind}', MESSAGES.filterImages)

/** Locale-agnostic: the tree is the only `aside` with aria-label (the detail rail uses aria-labelledby), the content column the only labelled `section`. */
const SELECTOR = {
    treeAside: 'main aside[aria-label]:not([aria-labelledby])',
    contentSection: 'main section[aria-label]',
    fileInput: 'input[type=file]',
}

/** Containers that are not the content pane (tree aside, detail rail, breadcrumb / pagination nav, overlays). */
const NOT_CONTENT = 'aside, nav, header, [role=tree], [data-slot=sidebar], [role=dialog], [role=alertdialog], [role=menu], [data-slot=bar-sheet]'

/** First visible control with an accessible name matching `name` in one of `roles`, else the `fallback` CSS (nth). */
const pick = async (page, { name, roles = ['button'], fallback, nth = 0, within }) => {
    const scope = within ? page.locator(within).first() : page
    if (name) {
        for (const role of roles) {
            const locator = scope.getByRole(role, { name })
            const count = await locator.count()
            for (let index = 0; index < count; index += 1)
                if (
                    await locator
                        .nth(index)
                        .isVisible()
                        .catch(() => false)
                )
                    return locator.nth(index)
        }
    }
    if (fallback) {
        const locator = scope.locator(fallback)
        if ((await locator.count()) > nth) return locator.nth(nth)
    }
    throw new Error(`pick: nothing for name=${name} fallback=${fallback}`)
}

/**
 * Marks the first visible element inside `within` (default main) whose own text equals `text` and that is not inside
 * an excluded container, then returns a locator for it. Waits until it exists.
 */
export const markText = async (page, text, { within = 'main', exclude = NOT_CONTENT, timeout = 20000 } = {}) => {
    const token = `qa-${Math.random().toString(36).slice(2, 10)}`
    await page.waitForFunction(
        ({ text, within, exclude, token }) => {
            const scopes = [...document.querySelectorAll(within)]
            const candidates = scopes.flatMap((scope) =>
                [...scope.querySelectorAll('*')].filter((element) =>
                    [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() === text),
                ),
            )
            const visible = candidates.filter((element) => {
                if (exclude && element.closest(exclude)) return false
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden'
            })
            if (!visible.length) return false
            document.querySelectorAll(`[data-qa-pick="${token}"]`).forEach((element) => element.removeAttribute('data-qa-pick'))
            visible[0].setAttribute('data-qa-pick', token)
            return true
        },
        { text, within, exclude, token },
        { timeout },
    )
    return page.locator(`[data-qa-pick="${token}"]`)
}

/** Content-pane item (grid card / list row) by its file or folder name. */
export const contentItem = (page, name, options = {}) => markText(page, name, options)

/** Checkbox in the same row as the content item `name`. */
const rowCheckbox = async (page, name) => {
    const item = await contentItem(page, name)
    const token = `qa-${Math.random().toString(36).slice(2, 10)}`
    const found = await item.evaluate((element, token) => {
        let current = element
        while (current && current !== document.body) {
            const box = current.querySelector('[role=checkbox], input[type=checkbox]')
            if (box) {
                box.setAttribute('data-qa-pick', token)
                return true
            }
            current = current.parentElement
        }
        return false
    }, token)
    if (!found) throw new Error(`rowCheckbox: no checkbox near "${name}"`)
    return page.locator(`[data-qa-pick="${token}"]`)
}

/** Any element matching the CSS selector is visible (unlike waitForSelector, not only the first match). */
export const anyVisible = (selector) => async (page, timeout) =>
    page
        .waitForFunction(
            (target) =>
                [...document.querySelectorAll(target)].some((element) => {
                    const rect = element.getBoundingClientRect()
                    const style = getComputedStyle(element)
                    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
                }),
            selector,
            { timeout },
        )
        .then(() => true)
        .catch(() => false)

const isAnyVisible = (page, selector) =>
    page.evaluate(
        (target) =>
            [...document.querySelectorAll(target)].some((element) => {
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
            }),
        selector,
    )

const contentReady = (name) => async (page, timeout) =>
    markText(page, name, { timeout })
        .then(() => true)
        .catch(() => false)

const roleReady = (role, name) => async (page, timeout) =>
    page
        .getByRole(role, name ? { name } : undefined)
        .first()
        .waitFor({ state: 'visible', timeout })
        .then(() => true)
        .catch(() => false)

const waitRole = (page, role, name, timeout = 15000) =>
    page
        .getByRole(role, name ? { name } : undefined)
        .first()
        .waitFor({ state: 'visible', timeout })

const waitCurrentCrumb = (page, name, timeout = 15000) =>
    page.waitForFunction(
        (target) => [...document.querySelectorAll('nav [aria-current="page"]')].some((element) => element.textContent.trim() === target),
        name,
        { timeout },
    )

/** Scrolls through long document pages once (lazy images, window VirtualScroll) and returns to the top. */
const revealByScrolling = async (page) => {
    const viewportHeight = page.viewportSize().height
    const total = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y <= total; y += Math.round(viewportHeight * 0.75)) {
        await page.evaluate((top) => window.scrollTo(0, top), y)
        await page.waitForTimeout(100)
    }
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(1300)
}

/** Grid / list view toggle (`ToggleGroup` items are role radio, names 격자 보기 / 목록 보기). */
const switchView = async (page, mode) => {
    const button = await pick(page, { name: mode === 'list' ? NAMES.listView : NAMES.gridView, roles: ['radio', 'button', 'tab'] })
    await button.click()
    if (mode === 'list') await anyVisible(`${SELECTOR.contentSection} [role=checkbox]`)(page, 10000)
}

/**
 * Opens a folder the way a user can at each width:
 * - below 768: one tap on the content card
 * - 768 and up: double click on the content card. The first click only selects, and the detail waits for
 *   the gap of a double click.
 */
const openFolder = async (page, name) => {
    const width = page.viewportSize().width
    const item = await contentItem(page, name)
    if (isTouchLayout(width)) await item.click()
    else await item.dblclick()
    await waitCurrentCrumb(page, name)
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
}

const openContextMenu = async (page, name) => {
    const item = await contentItem(page, name)
    await item.click({ button: 'right' })
    await waitRole(page, 'menu')
    await page.waitForTimeout(250)
}

const chooseContextItem = async (page, name, menuItem) => {
    await openContextMenu(page, name)
    await page.getByRole('menuitem', { name: menuItem }).first().click()
}

const openTreeSheet = async (page) => {
    const trigger = await pick(page, { name: NAMES.treeSheet })
    await trigger.click()
    await waitRole(page, 'dialog')
    await page.waitForTimeout(450)
}

const openMenu = async (page, name) => {
    const trigger = await pick(page, { name })
    await trigger.click()
    await waitRole(page, 'menu')
    await page.waitForTimeout(350)
}

const waitImageLoaded = (page, alt, { minWidth = 0, within = 'body', timeout = 15000 } = {}) =>
    page.waitForFunction(
        ({ alt, minWidth, within }) =>
            [...document.querySelectorAll(`${within} img`)].some((image) => {
                if (image.getAttribute('alt') !== alt) return false
                const rect = image.getBoundingClientRect()
                return rect.width > minWidth && image.complete && image.naturalWidth > 0
            }),
        { alt, minWidth, within },
        { timeout },
    )

/** Waits for a load error Alert (role=alert with 불러오지 못했습니다) inside `scope`. */
const waitAlertIn = (page, scope, timeout = 20000) =>
    page.waitForFunction(
        ({ scope, title }) =>
            [...document.querySelectorAll(`${scope} [role=alert]`)].some(
                (element) => element.textContent.includes(title) && element.getBoundingClientRect().height > 0,
            ),
        { scope, title: TEXT.loadError },
        { timeout },
    )

const hasAlertIn = (page, scope) =>
    page.evaluate(
        ({ scope, title }) =>
            [...document.querySelectorAll(`${scope} [role=alert]`)].some(
                (element) => element.textContent.includes(title) && element.getBoundingClientRect().height > 0,
            ),
        { scope, title: TEXT.loadError },
    )

/** Clicks 다시 시도 inside `scope` and waits for that scope's alert to go away. */
const retryIn = async (page, scope) => {
    await page.locator(scope).first().getByRole('button', { name: TEXT.retry }).first().click()
    await page.waitForFunction(
        ({ scope, title }) =>
            ![...document.querySelectorAll(`${scope} [role=alert]`)].some(
                (element) => element.textContent.includes(title) && element.getBoundingClientRect().height > 0,
            ),
        { scope, title: TEXT.loadError },
        { timeout: 15000 },
    )
}

/** Selects rows in list view by checkbox. */
const checkRows = async (page, names) => {
    for (const name of names) {
        const checkbox = await rowCheckbox(page, name)
        await checkbox.click()
        await page.waitForTimeout(150)
    }
    await page
        .getByText(new RegExp(`^${names.length}\\s*개$`))
        .first()
        .waitFor({ state: 'visible', timeout: 5000 })
        .catch(() => {})
}

/** Sub-bar state: are the view cells (ToggleGroup) and the selection cells (선택 해제) visible, and how wide is the content column. */
const subBarState = (page) =>
    page.evaluate(
        ({ section, deselectLabel }) => {
            const root = document.querySelector(section)
            const visible = (element) => {
                if (!element) return false
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
            }
            const toggle = root?.querySelector('[data-slot=toggle-group]')
            const deselect = [...(root?.querySelectorAll('button[aria-label]') ?? [])].find(
                (element) => element.getAttribute('aria-label') === deselectLabel,
            )
            return { contentWidth: root?.getBoundingClientRect().width ?? 0, hasViewCells: visible(toggle), hasSelectionCells: visible(deselect) }
        },
        { section: SELECTOR.contentSection, deselectLabel: TEXT.deselect },
    )

const UPLOAD_FILES = [
    { name: 'slow-render-final-4k.mp4', mimeType: 'video/mp4', size: 12 * 1024 * 1024 },
    { name: 'slow-archive-backup.zip', mimeType: 'application/zip', size: 8 * 1024 * 1024 },
    { name: 'done-meeting-notes.txt', mimeType: 'text/plain', size: 2048 },
    { name: 'fail-network-drop.mov', mimeType: 'video/quicktime', size: 256 * 1024 },
    { name: 'dup-contract-2026.pdf', mimeType: 'application/pdf', size: 64 * 1024 },
]

const desktopOnly = (width) => !isTouchLayout(width)
const narrowOnly = (width) => !hasTreeSidebar(width)
const railOnly = (width) => hasDetailRail(width)

const swapAssertion = async (page) => {
    const state = await subBarState(page)
    const isNarrow = state.contentWidth < NARROW_CONTENT_MAX
    const pass = state.hasSelectionCells && (isNarrow ? !state.hasViewCells : state.hasViewCells)
    return [
        {
            check: 'state:selection-replaces-view-cells',
            pass,
            detail: `content=${state.contentWidth.toFixed(0)}px narrow=${isNarrow} viewCells=${state.hasViewCells} selectionCells=${state.hasSelectionCells}`,
        },
    ]
}

/** The current breadcrumb item (aria-current=page inside the sub-bar nav) must be inside the nav's visible box (the nav scrolls horizontally). */
const crumbAssertion = async (page) => {
    const state = await page.evaluate((section) => {
        const nav = document.querySelector(`${section} > .h-sub-bar nav`)
        const current = nav?.querySelector('[aria-current="page"]')
        if (!nav || !current) return null
        const box = nav.getBoundingClientRect()
        const rect = current.getBoundingClientRect()
        const visibleWidth = Math.max(0, Math.min(rect.right, box.right) - Math.max(rect.left, box.left))
        return {
            text: current.textContent.trim(),
            visibleRatio: rect.width ? visibleWidth / rect.width : 0,
            navWidth: box.width,
            scrollLeft: nav.scrollLeft,
            scrollWidth: nav.scrollWidth,
        }
    }, SELECTOR.contentSection)
    if (!state) return [{ check: 'state:current-crumb-visible', pass: false, detail: 'no breadcrumb nav / current item' }]
    return [
        {
            check: 'state:current-crumb-visible',
            pass: state.visibleRatio >= 0.5,
            detail: `current="${state.text}" visible=${Math.round(state.visibleRatio * 100)}% nav=${Math.round(state.navWidth)}px scrollLeft=${state.scrollLeft} scrollWidth=${state.scrollWidth}`,
        },
    ]
}

/**
 * Screen catalog. Each entry: name, path, isSignedIn (default true), cookies, storage (localStorage),
 * isShown (filter by width), ready (CSS selector: any match visible, or async (page, timeout) => boolean), prepare(page, context),
 * assert(page, { width }) => [{ check, pass, detail }] (state checks recorded as state:*), waitUntil, expectStatus (default 200),
 * expectPath, allowStatus (console), hasHeader (main header expected), isWorkbench (/storage fixed-viewport checks),
 * fullPage (default true), settleMs / networkTimeout / readyTimeout, how (doc).
 */
export const SCREENS = [
    {
        name: 'landing',
        isSmoke: true,
        path: '/',
        isSignedIn: false,
        ready: anyVisible('main h1'),
        settleMs: 600,
        prepare: revealByScrolling,
        hasHeader: true,
        how: '비로그인으로 / 진입, 끝까지 한 번 스크롤한 뒤 맨 위로',
    },
    {
        name: 'landing-auth',
        path: '/',
        ready: anyVisible('header [data-slot=avatar]'),
        settleMs: 600,
        prepare: revealByScrolling,
        hasHeader: true,
        how: '로그인으로 / 진입, 헤더 아바타 표시 대기',
    },
    {
        name: 'login',
        isSmoke: true,
        path: '/login',
        isSignedIn: false,
        ready: roleReady('button', TEXT.login),
        settleMs: 500,
        how: '비로그인으로 /login',
    },
    {
        name: 'locale-menu',
        fullPage: false,
        path: '/',
        isSignedIn: false,
        ready: roleReady('button', NAMES.language),
        hasHeader: true,
        prepare: (page) => openMenu(page, NAMES.language),
        assert: async (page) => [
            {
                check: 'state:menu-open',
                pass: await isAnyVisible(page, '[data-slot=dropdown-menu-content] [role=menuitemradio]'),
                detail: '로케일 라디오 항목',
            },
        ],
        how: '비로그인으로 / 헤더의 "언어" 셀 클릭 → 로케일 메뉴(라디오 3개)',
    },
    {
        name: 'storage-root',
        isSmoke: true,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        how: '/storage 첫 화면(격자 보기, 루트, 1쪽)',
    },
    {
        name: 'storage-list',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: (page) => switchView(page, 'list'),
        how: '서브 바의 "목록 보기"(ToggleGroup 라디오) 클릭',
    },
    {
        name: 'storage-folder',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openFolder(page, FOLDER.project)
            await openFolder(page, FOLDER.nested)
            await contentItem(page, FOLDER.deepest)
            await page.waitForTimeout(400)
        },
        assert: crumbAssertion,
        how: '"프로젝트" → "2026 리디자인" 2단 진입. 768 미만은 카드를 한 번 탭하고 768 이상은 두 번 누른다',
    },
    {
        name: 'storage-dblclick-folder',
        path: '/storage',
        isShown: desktopOnly,
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const item = await contentItem(page, FOLDER.project)
            const box = await item.boundingBox()
            const x = box.x + box.width / 2
            const y = box.y + box.height / 2
            await page.mouse.click(x, y)
            await page.waitForTimeout(HUMAN_DOUBLE_CLICK_INTERVAL_MS)
            await page.mouse.click(x, y)
            await page.waitForTimeout(1200)
        },
        assert: async (page) => {
            const crumb = await page.evaluate(
                (section) => document.querySelector(`${section} > .h-sub-bar nav [aria-current="page"]`)?.textContent.trim() ?? null,
                SELECTOR.contentSection,
            )
            const dialogs = await page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].length)
            const hasRail = await isAnyVisible(page, 'main aside h2')
            return [
                {
                    check: 'state:card-dblclick-opens-folder',
                    pass: crumb === FOLDER.project && dialogs === 0 && !hasRail,
                    detail: `current crumb="${crumb}" open dialogs=${dialogs} rail=${hasRail}`,
                },
            ]
        },
        how: '768 이상(데스크톱 동작 구간): 내용의 "프로젝트" 카드를 사람처럼 두 번 클릭(간격 120ms) → 폴더가 열리고 상세(레일 · Sheet)는 열리지 않는지. 첫 클릭은 선택만 하고 상세는 DOUBLE_CLICK_GAP_MS(250) 뒤에 연다',
    },
    {
        name: 'storage-empty',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openFolder(page, FOLDER.empty)
            await anyVisible(`${SELECTOR.contentSection} [data-slot=empty]`)(page, 8000)
        },
        assert: crumbAssertion,
        how: '"빈 폴더" 진입(열기 조작은 storage-folder 와 같음)',
    },
    {
        name: 'storage-detail',
        fullPage: (width) => hasDetailRail(width),
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const item = await contentItem(page, ASSET.image)
            await item.click()
            await page.getByText(TEXT.detailTitle, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
            await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
            await waitImageLoaded(page, ASSET.image, { minWidth: 100 }).catch(() => {})
            await page.waitForTimeout(500)
        },
        assert: async (page, { width }) => {
            const isRail = await isAnyVisible(page, 'main aside h2')
            const isSheet = await isAnyVisible(page, '[data-slot=bar-sheet]')
            return [
                {
                    check: 'state:detail-form',
                    pass: hasDetailRail(width) ? isRail && !isSheet : isSheet && !isRail,
                    detail: `rail=${isRail} sheet=${isSheet} expected=${hasDetailRail(width) ? 'rail' : 'sheet'}`,
                },
            ]
        },
        how: '이미지 카드 "hero-banner.png" 한 번 클릭(선택 + 상세). 1024 이상은 오른쪽 레일, 미만은 오른쪽 Sheet(뷰포트만 찍음)',
    },
    {
        name: 'storage-selected',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await page.keyboard.press('Control+a')
            await page
                .getByText(/^\d+\s*개$/)
                .first()
                .waitFor({ state: 'visible', timeout: 5000 })
        },
        assert: swapAssertion,
        how: '격자 보기에서 Ctrl+A(전체 선택 단축키) → 모든 카드 선택 표시 + 서브 바 선택 셀',
    },
    {
        name: 'storage-list-selected',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await switchView(page, 'list')
            await checkRows(page, SELECTED_ROWS)
        },
        assert: swapAssertion,
        how: '목록 보기 → "문서" · "hero-banner.png" · "invoice-2026-11.pdf" 행 체크박스 클릭 → 서브 바 선택 셀. 내용 열 672px 미만(380 · 768)은 선택 셀이 보기 셀을 대신한다',
    },
    {
        name: 'storage-list-end',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await switchView(page, 'list')
            await page.evaluate((section) => {
                const viewport = document.querySelector(`${section} [data-slot=virtual-scroll-viewport]`)
                viewport.scrollTop = viewport.scrollHeight
            }, SELECTOR.contentSection)
            await page.waitForTimeout(1500)
        },
        assert: async (page) => {
            const state = await page.evaluate((section) => {
                const viewport = document.querySelector(`${section} [data-slot=virtual-scroll-viewport]`)
                const rows = [...(viewport?.querySelectorAll('li') ?? [])]
                const last = rows.at(-1)?.getBoundingClientRect()
                const pagination = document.querySelector(`${section} [data-slot=page-nav]`)?.getBoundingClientRect()
                return {
                    atEnd: !!viewport && viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1,
                    isScrollable: !!viewport && viewport.scrollHeight > viewport.clientHeight + 1,
                    lastBottom: last?.bottom ?? null,
                    paginationTop: pagination?.top ?? null,
                }
            }, SELECTOR.contentSection)
            return [
                {
                    check: 'state:list-scrolled-to-end',
                    pass: state.atEnd,
                    detail: `scrollable=${state.isScrollable} lastRowBottom=${state.lastBottom} paginationTop=${state.paginationTop}`,
                },
            ]
        },
        how: '목록 보기 → 내용 스크롤 영역을 끝까지 내림(마지막 행 border-b 와 페이지 이동 바 border-t 가 맞닿는지)',
    },
    {
        name: 'storage-selection-narrow',
        path: '/storage',
        isShown: railOnly,
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await switchView(page, 'list')
            const item = await contentItem(page, ASSET.image)
            await item.click()
            await page.getByText(TEXT.detailTitle, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
            const checkbox = await rowCheckbox(page, ASSET.pdf)
            await checkbox.click()
            await page
                .getByText(/^2\s*개$/)
                .first()
                .waitFor({ state: 'visible', timeout: 5000 })
            await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
        },
        assert: swapAssertion,
        how: '1024 이상: 목록 보기 → "hero-banner.png" 행 클릭(선택 + 상세 레일) → "invoice-2026-11.pdf" 체크박스. 1024 는 내용 열 448px 라 선택 셀이 보기 셀을 대신하고, 1280 이상은 둘 다 보인다',
    },
    {
        name: 'storage-context',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: (page) => openContextMenu(page, ASSET.image),
        how: '이미지 카드 우클릭 → 컨텍스트 메뉴(이름 변경 · 다운로드 · 미리보기 · 삭제)',
    },
    {
        name: 'storage-rename',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await chooseContextItem(page, ASSET.image, TEXT.rename)
            await waitRole(page, 'dialog')
            await page.waitForTimeout(400)
        },
        how: '이미지 카드 우클릭 → "이름 변경"',
    },
    {
        name: 'storage-delete',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await chooseContextItem(page, ASSET.image, TEXT.delete)
            await waitRole(page, 'alertdialog')
            await page.waitForTimeout(400)
        },
        how: '이미지 카드 우클릭 → "삭제"',
    },
    {
        name: 'storage-create-folder',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const width = page.viewportSize().width
            if (!hasTreeSidebar(width)) await openTreeSheet(page)
            const button = await pick(page, { name: TEXT.newFolder })
            await button.click()
            await page.getByRole('dialog', { name: TEXT.newFolderTitle }).first().waitFor({ state: 'visible', timeout: 10000 })
            await page.waitForTimeout(400)
        },
        how: '트리 머리의 "새 폴더" 셀 클릭(768 미만은 서브 바 첫 셀 "폴더 목록 열기"로 트리 Sheet 를 먼저 연다)',
    },
    {
        name: 'storage-preview',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            const width = page.viewportSize().width
            if (isTouchLayout(width)) {
                await chooseContextItem(page, ASSET.image, TEXT.preview)
            } else {
                const item = await contentItem(page, ASSET.image)
                await item.dblclick()
            }
            await waitImageLoaded(page, ASSET.image, { minWidth: 240, within: '[role=dialog]' })
            await page.waitForTimeout(400)
        },
        how: '768 이상은 이미지 카드 더블클릭(첫 클릭은 선택만, 상세는 열리지 않음), 768 미만은 우클릭 → "미리보기"',
    },
    {
        name: 'storage-sort-menu',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: (page) => openMenu(page, NAMES.sort),
        how: '서브 바 "정렬" 셀 클릭 → 정렬 메뉴(기준 3 + 순서 2 라디오)',
    },
    {
        name: 'storage-filter-menu',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openMenu(page, NAMES.filter)
            await page.getByRole('menuitemradio', { name: TEXT.filterImages }).first().click()
            await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
            await page.waitForTimeout(500)
            await openMenu(page, NAMES.filter)
        },
        assert: async (page) => {
            const label = await page.evaluate(() =>
                [...document.querySelectorAll('main [aria-haspopup=menu]')].map((element) => element.getAttribute('aria-label')),
            )
            return [{ check: 'state:filter-active', pass: label.includes(FILTER_LABEL), detail: `menu triggers=${label.join(' | ')}` }]
        },
        how: '서브 바 "필터" 셀 → "이미지" 선택(트리거가 "필터: 이미지" + bg-muted) → 다시 열어 메뉴 표시',
    },
    {
        name: 'storage-uploading',
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        networkTimeout: 1500,
        allowStatus: [409, 500],
        keepPointer: true,
        prepare: async (page) => {
            const files = UPLOAD_FILES.map((file) => ({ name: file.name, mimeType: file.mimeType, buffer: Buffer.alloc(file.size, 0x5a) }))
            await page.locator(SELECTOR.fileInput).first().setInputFiles(files)
            await page.getByText(UPLOAD_FILES[0].name, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
            await page
                .locator('[data-sonner-toast]')
                .first()
                .waitFor({ state: 'visible', timeout: 8000 })
                .catch(() => {})
            await page.waitForTimeout(1200)
        },
        assert: async (page) => {
            const toasts = await page.evaluate(() =>
                [...document.querySelectorAll('[data-sonner-toast]')].map((toast) => (toast.textContent ?? '').trim().slice(0, 30)),
            )
            const overlap = await page.evaluate((section) => {
                const band = [...document.querySelectorAll(`${section} > section`)]
                    .find((element) => element.querySelector('ul'))
                    ?.getBoundingClientRect()
                return [...document.querySelectorAll('[data-sonner-toast]')].some((toast) => {
                    const rect = toast.getBoundingClientRect()
                    return band && rect.left < band.right && rect.right > band.left && rect.top < band.bottom && rect.bottom > band.top
                })
            }, SELECTOR.contentSection)
            const covered = await page.evaluate((section) => {
                const toastRects = [...document.querySelectorAll('[data-sonner-toast]')].map((toast) => toast.getBoundingClientRect())
                return [...document.querySelectorAll(`${section} [data-slot=page-nav] button, ${section} [data-slot=page-nav] p`)]
                    .map((element) => ({ element, rect: element.getBoundingClientRect() }))
                    .filter(({ rect }) =>
                        toastRects.some(
                            (toast) => toast.left < rect.right && toast.right > rect.left && toast.top < rect.bottom && toast.bottom > rect.top,
                        ),
                    )
                    .map(
                        ({ element, rect }) =>
                            `${element.getAttribute('aria-label') ?? element.textContent.trim()}@${Math.round(rect.left)},${Math.round(rect.top)}`,
                    )
            }, SELECTOR.contentSection)
            return [
                { check: 'state:toast-shown', pass: toasts.length > 0, detail: `toasts=${toasts.length}` },
                {
                    check: 'state:toast-over-transfer-list',
                    pass: null,
                    detail: `toasts=${toasts.length} [${toasts.join(' / ')}] overlapBand=${overlap}`,
                },
                { check: 'state:toasts-clear-of-pagination', pass: covered.length === 0, detail: `covered=${covered.join(' ') || '-'}` },
            ]
        },
        how: '숨은 파일 입력에 5개 파일 주입(slow* 2개 = 천천히 받는 업로드 진행 중, done* = 완료, fail* = 업로드 500, dup* = prepare 409) → 전송 띠 + 토스트(토스트가 4초 뒤 사라지므로 포인터를 옮기지 않고 첫 토스트 뒤 1.2초에 찍음)',
    },
    {
        name: 'storage-transfer-delete',
        path: '/storage',
        cookies: { mock_delay: '2500', mock_delay_on: 'items-delete' },
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        networkTimeout: 1500,
        prepare: async (page) => {
            await switchView(page, 'list')
            await page.keyboard.press('Control+a')
            const action = await pick(page, { name: NAMES.deleteAction, within: SELECTOR.contentSection })
            await action.click()
            await waitRole(page, 'alertdialog')
            await page.getByRole('alertdialog').getByRole('button', { name: NAMES.deleteAction }).click()
            await page.getByText(new RegExp(TEXT.deleting)).first().waitFor({ state: 'visible', timeout: 8000 })
            await page.waitForTimeout(3200)
        },
        assert: async (page) => {
            const label = await page.evaluate(
                ({ section, deleting }) =>
                    [...document.querySelectorAll(`${section} [role=status]`)]
                        .map((element) => element.textContent ?? '')
                        .find((text) => text.includes(deleting)) ?? null,
                { section: SELECTOR.contentSection, deleting: TEXT.deleting },
            )
            return [{ check: 'state:delete-band', pass: label !== null, detail: `status="${label}"` }]
        },
        how: '스위치 mock_delay=2500, mock_delay_on=items-delete. 목록 보기에서 전체 선택 → "삭제" → 확인 → 약 3.2초 뒤. 열 개씩 보내므로 둘째 묶음을 지우는 중이다',
    },
    {
        name: 'storage-loading',
        path: '/storage',
        cookies: { mock_delay: '20000', mock_delay_on: 'folders,assets,quota' },
        waitUntil: 'commit',
        ready: anyVisible('main [aria-busy=true]'),
        networkTimeout: 1200,
        settleMs: 500,
        isWorkbench: true,
        hasHeader: true,
        how: '스위치 mock_delay=20000, mock_delay_on=folders,assets,quota → 서버 prefetch 가 멈춘 동안 Suspense fallback(StorageLoading)',
    },
    {
        name: 'storage-error',
        path: '/storage',
        cookies: { mock_fail: 'assets' },
        allowStatus: [500],
        ready: async (page, timeout) =>
            waitAlertIn(page, SELECTOR.contentSection, timeout)
                .then(() => true)
                .catch(() => false),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page, context) => {
            await clearSwitches(context, ['mock_fail'])
            if (hasTreeSidebar(page.viewportSize().width) && (await hasAlertIn(page, SELECTOR.treeAside))) await retryIn(page, SELECTOR.treeAside)
            await page.waitForTimeout(300)
        },
        assert: async (page, { width }) => {
            const content = await hasAlertIn(page, SELECTOR.contentSection)
            const tree = await hasAlertIn(page, SELECTOR.treeAside)
            return [
                {
                    check: 'state:content-error-only',
                    pass: content && (!hasTreeSidebar(width) || !tree),
                    detail: `contentAlert=${content} treeAlert=${tree}`,
                },
            ]
        },
        how: '쿠키 mock_fail=assets 로 진입(트리 · 내용의 에셋 조회 500) → 쿠키를 지우고 768 이상은 트리의 "다시 시도"만 눌러 내용 오류만 남김',
    },
    {
        name: 'storage-tree-error',
        fullPage: (width) => hasTreeSidebar(width),
        path: '/storage',
        cookies: { mock_fail: 'assets' },
        allowStatus: [500],
        ready: async (page, timeout) =>
            waitAlertIn(page, SELECTOR.contentSection, timeout)
                .then(() => true)
                .catch(() => false),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page, context) => {
            await clearSwitches(context, ['mock_fail'])
            await retryIn(page, SELECTOR.contentSection)
            await contentItem(page, ASSET.image)
            if (!hasTreeSidebar(page.viewportSize().width)) await openTreeSheet(page)
            await page.waitForTimeout(300)
        },
        assert: async (page, { width }) => {
            const content = await hasAlertIn(page, SELECTOR.contentSection)
            const tree = await hasAlertIn(page, hasTreeSidebar(width) ? SELECTOR.treeAside : '[data-slot=bar-sheet]')
            return [{ check: 'state:tree-error-only', pass: tree && !content, detail: `treeAlert=${tree} contentAlert=${content}` }]
        },
        how: '쿠키 mock_fail=assets 로 진입 → 쿠키를 지우고 내용의 "다시 시도"만 눌러 트리 오류만 남김. 768 미만은 트리 Sheet 를 열어 찍음',
    },
    {
        name: 'storage-deep-ja',
        path: '/storage',
        ...inLocale('ja'),
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        setup: async (context) => {
            const findChild = async (parentId, name) =>
                (await mockApi(context, `/api/drive/folders${parentId ? `?parentId=${parentId}` : ''}`)).find((folder) => folder.name === name)
            const project = await findChild(null, FOLDER.project)
            const nested = await findChild(project.id, FOLDER.nested)
            let parent = await findChild(nested.id, FOLDER.deepest)
            for (const name of DEEP_FOLDERS)
                parent = await mockApi(context, '/api/drive/folders', { method: 'POST', body: { name, parentId: parent.id } })
        },
        prepare: async (page) => {
            for (const name of [FOLDER.project, FOLDER.nested, FOLDER.deepest, ...DEEP_FOLDERS]) await openFolder(page, name)
            await page.waitForTimeout(400)
        },
        assert: async (page) => {
            const state = await page.evaluate((section) => {
                const bar = document.querySelector(`${section} > .h-sub-bar`)
                const crumbs = bar?.querySelector('nav')
                return {
                    barHeight: bar?.getBoundingClientRect().height ?? 0,
                    crumbScroll: crumbs ? crumbs.scrollWidth - crumbs.clientWidth : null,
                    lang: document.documentElement.lang,
                }
            }, SELECTOR.contentSection)
            return [
                {
                    check: 'state:sub-bar-one-line',
                    pass: Math.abs(state.barHeight - 40) <= 0.5,
                    detail: `subBar h=${state.barHeight} breadcrumb overflow=${state.crumbScroll}px (horizontal scroll) html lang=${state.lang}`,
                },
                ...(await crumbAssertion(page)),
            ]
        },
        how: '일본어(쿠키 storage-locale=ja). 진입 전 모의 API 로 "시안 v3 (최종)" 아래 3단(일본어 · 한국어+영문 긴 이름)을 더 만든 뒤 6단까지 진입 → 브레드크럼 깊이 6, 일본어 문구에서 서브 바 · 트리 머리가 한 줄인지',
    },
    {
        name: 'storage-tree-mobile',
        fullPage: false,
        path: '/storage',
        isShown: narrowOnly,
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: async (page) => {
            await openTreeSheet(page)
            await markText(page, FOLDER.project, { within: '[role=dialog]', exclude: null })
            await page.waitForTimeout(400)
        },
        how: '768 미만: 서브 바 첫 셀 "폴더 목록 열기" → 트리 시트',
    },
    {
        name: 'user-menu',
        fullPage: false,
        path: '/storage',
        ready: contentReady(ASSET.image),
        isWorkbench: true,
        hasHeader: true,
        prepare: (page) => openMenu(page, NAMES.userMenu),
        how: '헤더 "계정 메뉴" 셀 클릭 → 사용자 메뉴(이름 · 이메일, 마이페이지 · 나의 스토리지, 언어 라디오, 로그아웃)',
    },
    { name: 'mypage', isSmoke: true, path: '/mypage', ready: anyVisible('main input'), settleMs: 700, hasHeader: true, how: '/mypage' },
    {
        name: 'not-found',
        path: '/qa-not-found-page',
        isSignedIn: false,
        expectStatus: 404,
        allowStatus: [404],
        ready: anyVisible('a[href="/"]'),
        how: '없는 경로 /qa-not-found-page (404)',
    },
    {
        name: 'storage-anon',
        path: '/storage',
        isSignedIn: false,
        expectPath: '/login',
        ready: roleReady('button', TEXT.login),
        settleMs: 500,
        how: '보조 확인: 쿠키 없이 /storage → /login 으로 이동하는지(HTTP 는 스트리밍 응답이라 200, 이동은 NEXT_REDIRECT)',
    },
]

export const screenByName = (name) => SCREENS.find((screen) => screen.name === name)
export const screenAppliesTo = (screen, width) => !screen.isShown || screen.isShown(width)
