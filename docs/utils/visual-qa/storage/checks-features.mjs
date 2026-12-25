// Drives the site and checks what it sends to the mock hub.
// Usage: bun --no-env-file storage/checks-features.mjs [--widths 1280,380] [--only regex] [--concurrency 2] [--out checks-features] [--shots shots-checks]
import { writeFileSync } from 'node:fs'
import { launchBrowser } from '../../local-hub/browser'
import { clearSwitches, getOutputPath, listRequests, MOCK, setSwitches, settle, watchConsole } from '../lib.mjs'
import { BASE, consoleErrors, mockApi, openContext, shotsDir, SITE, TEXT } from './lib.mjs'

const argValue = (flag, fallback) => {
    const index = process.argv.indexOf(flag)
    return index === -1 ? fallback : process.argv[index + 1]
}
const WIDTHS = argValue('--widths', '1280,380').split(',').map(Number)
const ONLY = argValue('--only', null)
const CONCURRENCY = Number(argValue('--concurrency', '2'))
const OUT = argValue('--out', 'checks-features')
const SHOTS = shotsDir(argValue('--shots', 'shots-checks'))
const THEME = 'dark'
const CHECK_TIMEOUT_MS = 150000

const { ui } = TEXT
const fill = (text, values) => Object.entries(values).reduce((filled, [name, value]) => filled.replace(`{${name}}`, String(value)), text)

const T = {
    storage: TEXT.myStorage,
    folders: TEXT.folders,
    home: ui.home,
    newFolder: TEXT.newFolder,
    createTitle: TEXT.newFolderTitle,
    save: ui.save,
    cancel: ui.cancel,
    rename: TEXT.rename,
    download: TEXT.download,
    preview: TEXT.preview,
    move: TEXT.move,
    delete: TEXT.delete,
    detail: TEXT.detailTitle,
    close: ui.close,
    gridView: TEXT.gridView,
    listView: TEXT.listView,
    zoomIn: TEXT.zoomIn,
    zoomOut: TEXT.zoomOut,
    sort: TEXT.sort,
    filter: TEXT.filter,
    upload: TEXT.upload,
    openTree: TEXT.openFolderTree,
    breadcrumb: TEXT.breadcrumbLabel,
    prev: TEXT.previousPageLabel,
    next: TEXT.nextPageLabel,
    account: TEXT.accountMenuLabel.split(',')[0],
    myPage: TEXT.myPage,
    myStorage: TEXT.myStorage,
    logout: TEXT.logout,
    deselect: TEXT.deselect,
    folderCreated: TEXT.folderCreated,
    folderDuplicate: TEXT.errorFolderNameDuplicate,
    renamed: TEXT.renameSuccess,
    visibility: TEXT.visibilityUpdated,
    moved: TEXT.moveSuccess,
    uploaded: TEXT.uploadSuccess,
    duplicateFile: TEXT.errorDuplicateFile,
    emptyFile: TEXT.errorFileEmpty,
    blockedExt: TEXT.errorBlockedExtension,
    deleted: TEXT.deleteSuccess,
    deleting: TEXT.deletingLabel,
    partialFail: (failed, total) => fill(TEXT.deletePartialFail, { failed, total }),
    empty: TEXT.emptyFolder,
    loadError: TEXT.loadError,
    retry: TEXT.retry,
    drop: TEXT.dropFiles,
    pending: TEXT.uploadPending,
    uploadFailed: TEXT.uploadFailedStatus,
    clearCompleted: TEXT.clearCompleted,
    loading: ui.loading,
    publicOn: TEXT.publicFile,
    publicOff: TEXT.privateFile,
    togglePublic: TEXT.togglePublic,
    notFound: TEXT.notFoundTitle,
    goHome: ui.goHome,
    profileEdit: TEXT.profileEdit,
    profileSaved: TEXT.profileNameSaved,
    nameRequired: TEXT.profileNameRequired,
}

const CONTENT = `main section[aria-label="${T.storage}"]`
const SEL = {
    header: 'header[data-sticky-chrome=header]',
    logo: 'header a[href="/"]',
    themeButton: 'header button[data-slot=theme-button]',
    localeTrigger: 'header [data-slot=locale-dropdown]',
    accountTrigger: 'header [aria-haspopup=menu]:not([data-slot=locale-dropdown])',
    content: CONTENT,
    subBar: `${CONTENT} > div.h-sub-bar`,
    tree: `main aside[aria-label="${T.folders}"]`,
    card: 'button[aria-pressed]',
    crumbCurrent: `nav[aria-label="${T.breadcrumb}"] [aria-current="page"]`,
    crumbNav: `nav[aria-label="${T.breadcrumb}"]`,
    pagination: '[data-slot=page-nav]',
    toast: '[data-sonner-toast]',
    detailRail: 'main aside[aria-labelledby]',
    fileInput: 'input[type=file]',
    contentStatus: `${CONTENT} [role=status][aria-label="${T.loading}"], ${CONTENT} [aria-busy=true]`,
}

const USER = { name: '홍길동', email: 'user@example.com' }
const NAME = {
    image: 'hero-banner.png',
    pdf: 'invoice-2026-11.pdf',
    project: '프로젝트',
    nested: '2026 리디자인',
    docs: '문서',
    empty: '빈 폴더',
    treeRootFile: '기획안.docx',
}
const LOCKED_FOLDER = 'locked-folder'
const ROOT_FOLDER_COUNT = 6
const PAGE_SIZE = 20

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const isTouchLayout = (width) => width < 768
const hasTreeRail = (width) => width >= 768
const hasDetailRail = (width) => width >= 1024

const results = []

const requestsSince = async (scope, since, match = () => true) => {
    const requests = await listRequests({ qa: { scope } }, { limit: 2000 })
    return requests.filter((request) => request.at >= since && match(request))
}

const waitForRequests = async (scope, since, match, { min = 1, timeout = 12000 } = {}) => {
    const end = Date.now() + timeout
    let found = []
    while (Date.now() < end) {
        found = await requestsSince(scope, since, match)
        if (found.length >= min) return found
        await sleep(200)
    }
    return found
}

const isVisible = (locator, timeout = 8000) =>
    locator
        .first()
        .waitFor({ state: 'visible', timeout })
        .then(() => true)
        .catch(() => false)

const isHidden = (locator, timeout = 8000) =>
    locator
        .first()
        .waitFor({ state: 'hidden', timeout })
        .then(() => true)
        .catch(() => false)

const toast = (page, text) => page.locator(SEL.toast).filter({ hasText: text })

const card = (page, name) =>
    page
        .locator(SEL.content)
        .locator(SEL.card)
        .filter({ has: page.getByText(name, { exact: true }) })
const listRow = (page, name) =>
    page
        .locator(SEL.content)
        .locator('li')
        .filter({ has: page.getByText(name, { exact: true }) })
const subBarButton = (page, name) => page.locator(SEL.subBar).getByRole('button', { name, exact: true })
/** Finds a button whose name also tells its value, such as the sort button. */
const valueButton = (page, name) => page.locator(SEL.subBar).getByRole('button', { name: new RegExp(`^${name}`) })
const nameInput = (page, title) => page.getByRole('dialog', { name: title }).locator('input')
const isOff = (locator) => locator.evaluate((element) => element.disabled || element.getAttribute('aria-disabled') === 'true')
const isItemDelete = (request) => request.path === '/api/drive/items/delete'
const isItemMove = (request) => request.path === '/api/drive/items/move'

const currentCrumb = (page) =>
    page
        .locator(SEL.crumbCurrent)
        .first()
        .textContent({ timeout: 5000 })
        .then((text) => text?.trim() ?? null)
        .catch(() => null)

const waitCrumb = (page, name, timeout = 15000) =>
    page
        .waitForFunction(
            ({ selector, name }) => [...document.querySelectorAll(selector)].some((element) => element.textContent.trim() === name),
            { selector: SEL.crumbCurrent, name },
            { timeout },
        )
        .then(() => true)
        .catch(() => false)

const gotoStorage = async (page) => {
    await page.goto(`${BASE}/storage`, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await card(page, NAME.image).first().waitFor({ state: 'visible', timeout: 60000 })
    await settle(page, 300, 5000)
}

const treeRoot = async (page, width) => {
    if (hasTreeRail(width)) return page.locator(SEL.tree)
    const dialog = page.getByRole('dialog', { name: T.folders })
    if (!(await dialog.isVisible().catch(() => false))) {
        await page.getByRole('button', { name: T.openTree }).click()
        await dialog.waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(400)
    }
    return dialog
}

const closeTreeSheet = async (page) => {
    const dialog = page.getByRole('dialog', { name: T.folders })
    if (!(await dialog.isVisible().catch(() => false))) return
    for (let attempt = 0; attempt < 3 && (await dialog.isVisible().catch(() => false)); attempt += 1) {
        await page.waitForTimeout(300)
        await dialog
            .getByRole('button', { name: T.close })
            .click()
            .catch(() => {})
        await dialog.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {})
    }
    await page.waitForTimeout(200)
}

const treeFolder = (page, root, name) => root.locator('button[aria-expanded]').filter({ has: page.getByText(name, { exact: true }) })

const detailRoot = (page, width) => (hasDetailRail(width) ? page.locator(SEL.detailRail) : page.getByRole('dialog', { name: T.detail }))

/** The detail Sheet opens DOUBLE_CLICK_GAP_MS (250) after a single click, so wait briefly for it before closing. */
const closeDetailSheet = async (page) => {
    const sheet = page.getByRole('dialog', { name: T.detail })
    await sheet.waitFor({ state: 'visible', timeout: 1200 }).catch(() => {})
    if (await sheet.isVisible().catch(() => false)) {
        await sheet.getByRole('button', { name: T.close }).click()
        await sheet.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
    }
}

/** Desktop (768+): double click (the first click only selects, and the detail opens after 250ms unless a second click comes). Touch layout: one tap. */
const openFolderCard = async (page, width, name) => {
    if (isTouchLayout(width)) await card(page, name).first().click()
    else await card(page, name).first().dblclick()
    return waitCrumb(page, name)
}

const openContextMenuOn = async (page, locator) => {
    await locator.first().click({ button: 'right' })
    const menu = page.getByRole('menu')
    await menu.first().waitFor({ state: 'visible', timeout: 5000 })
    await page.waitForTimeout(200)
    return menu.first()
}

const closeMenu = async (page) => {
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.querySelectorAll('[role=menu]').length === 0, null, { timeout: 4000 }).catch(() => {})
    await page.waitForTimeout(150)
}

const menuItemNames = async (menu) => (await menu.getByRole('menuitem').allTextContents()).map((text) => text.trim())

const describeActive = (page) =>
    page.evaluate(() => {
        const element = document.activeElement
        if (!element || element === document.body) return { tag: 'body' }
        return {
            tag: element.tagName.toLowerCase(),
            label: element.getAttribute('aria-label'),
            text: (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
            role: element.getAttribute('role'),
            id: element.id,
        }
    })

const focusIndicator = (page) =>
    page.evaluate(() => {
        const element = document.activeElement
        if (!element || element === document.body) return null
        const style = getComputedStyle(element)
        const transparent = (color) => color === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(color) || /\/\s*0\)$/.test(color)
        const outlineWidth = parseFloat(style.outlineWidth) || 0
        const outlineOffset = parseFloat(style.outlineOffset) || 0
        const hasOutline = style.outlineStyle !== 'none' && outlineWidth > 0 && !transparent(style.outlineColor)
        const shadows = style.boxShadow === 'none' ? [] : style.boxShadow.split(/,(?![^(]*\))/).map((part) => part.trim())
        const ringShadows = shadows.filter((part) => {
            if (/^(rgba\(0, 0, 0, 0\)|transparent)/.test(part) || /oklab\([^)]*\/ 0\)/.test(part) || /oklch\([^)]*\/ 0\)/.test(part)) return false
            const numbers = part.replace(/(rgba?|oklab|oklch|lab|lch|color)\([^)]*\)/g, '').match(/-?\d+(\.\d+)?px/g) ?? []
            const spread = numbers.length >= 4 ? parseFloat(numbers[3]) : 0
            return spread > 0
        })
        const rect = element.getBoundingClientRect()
        const extent = hasOutline ? outlineOffset + outlineWidth : 0
        let clippedBy = null
        if (extent > 0) {
            let parent = element.parentElement
            while (parent && parent !== document.body) {
                const parentStyle = getComputedStyle(parent)
                if (parentStyle.overflowX !== 'visible' || parentStyle.overflowY !== 'visible') {
                    const box = parent.getBoundingClientRect()
                    if (
                        rect.left - extent < box.left - 0.5 ||
                        rect.right + extent > box.right + 0.5 ||
                        rect.top - extent < box.top - 0.5 ||
                        rect.bottom + extent > box.bottom + 0.5
                    ) {
                        clippedBy = `${parent.tagName.toLowerCase()}.${(parent.getAttribute('class') ?? '').split(/\s+/).slice(0, 4).join('.')}`
                    }
                    break
                }
                parent = parent.parentElement
            }
        }
        return {
            outline: hasOutline ? `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} offset ${style.outlineOffset}` : null,
            rings: ringShadows,
            count: (hasOutline ? 1 : 0) + ringShadows.length,
            clippedBy,
            rect: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
        }
    })

const regionOf = (page) =>
    page.evaluate(
        ({ content, subBar, tree }) => {
            const element = document.activeElement
            if (!element || element === document.body) return 'body'
            if (element.closest('header')) return 'header'
            if (element.closest(tree)) return 'tree'
            if (element.closest(subBar)) return 'sub-bar'
            if (element.closest('[role=dialog]')) return 'dialog'
            if (element.closest(content)) return element.matches('button[aria-pressed]') ? 'card' : 'content'
            return 'other'
        },
        { content: SEL.content, subBar: SEL.subBar, tree: SEL.tree },
    )

const makeFiles = (specs) => specs.map((spec) => ({ name: spec.name, mimeType: spec.mimeType, buffer: Buffer.alloc(spec.size, 0x5a) }))

// ---------------------------------------------------------------------------------------------------------------------
// Checks. Each: id, widths (filter), run(t). t.open() opens an isolated context (new mock_scope), t.assert records.
// ---------------------------------------------------------------------------------------------------------------------

const CHECKS = [
    {
        id: 'header-logo',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            await page.locator(SEL.logo).click()
            await page.waitForURL((url) => url.pathname === '/', { timeout: 20000 }).catch(() => {})
            await t.assert('navigates-to-landing', new URL(page.url()).pathname === '/', page.url())
        },
    },
    {
        id: 'header-theme-cycle',
        run: async (t) => {
            const { page } = await t.open({ theme: 'system' })
            await page.emulateMedia({ colorScheme: 'dark' })
            await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 })
            const button = page.locator(SEL.themeButton).first()
            await button.waitFor({ state: 'visible', timeout: 30000 })
            await page.waitForFunction((selector) => !document.querySelector(selector)?.disabled, SEL.themeButton, { timeout: 10000 }).catch(() => {})
            const read = () =>
                page.evaluate(
                    (selector) => ({
                        dataTheme: document.documentElement.dataset.theme ?? null,
                        stored: localStorage.getItem('theme'),
                        label: document.querySelector(selector)?.getAttribute('aria-label') ?? null,
                    }),
                    SEL.themeButton,
                )
            const initial = await read()
            await t.assert('initial-system-dark', initial.dataTheme === 'dark' && /시스템/.test(initial.label ?? ''), JSON.stringify(initial))
            const sequence = []
            for (const expected of ['light', 'dark', 'system']) {
                await button.click()
                await page.waitForTimeout(250)
                const state = await read()
                sequence.push(state)
                const expectedData = expected === 'system' ? 'dark' : expected
                await t.assert(`click-to-${expected}`, state.stored === expected && state.dataTheme === expectedData, JSON.stringify(state))
            }
            await page.emulateMedia({ colorScheme: 'light' })
            await page.waitForTimeout(300)
            const systemLight = await read()
            await t.assert('system-follows-os', systemLight.dataTheme === 'light', JSON.stringify(systemLight))
            await page.emulateMedia({ colorScheme: 'dark' })
            await button.click()
            await page.waitForTimeout(250)
            await page.reload({ waitUntil: 'domcontentloaded' })
            await button.waitFor({ state: 'visible', timeout: 20000 })
            await page.waitForTimeout(500)
            const afterReload = await read()
            await t.assert(
                'persists-after-reload',
                afterReload.stored === 'light' && afterReload.dataTheme === 'light' && /라이트/.test(afterReload.label ?? ''),
                JSON.stringify(afterReload),
            )
        },
    },
    {
        id: 'header-locale',
        run: async (t) => {
            const { page } = await t.open({ isSignedIn: false })
            await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 })
            const trigger = page.locator(SEL.localeTrigger).first()
            await trigger.waitFor({ state: 'visible', timeout: 30000 })
            await settle(page, 300, 4000)
            const readState = () =>
                page.evaluate(() => ({ lang: document.documentElement.lang, cookie: document.cookie.match(/storage-locale=([^;]+)/)?.[1] ?? null }))
            const choose = async (name) => {
                await trigger.click()
                await page.getByRole('menuitemradio', { name }).click()
                await page.waitForTimeout(400)
                return { ...(await readState()), label: await trigger.getAttribute('aria-label') }
            }
            await t.assert(
                'trigger-names-language',
                ((await trigger.getAttribute('aria-label')) ?? '').includes('한국어'),
                await trigger.getAttribute('aria-label'),
            )
            const english = await choose('English')
            await t.assert(
                'english-applied',
                english.lang === 'en' && english.cookie === 'en' && english.label?.includes('English'),
                JSON.stringify(english),
            )
            const japanese = await choose('日本語')
            await t.assert(
                'japanese-applied',
                japanese.lang === 'ja' && japanese.cookie === 'ja' && japanese.label?.includes('日本語'),
                JSON.stringify(japanese),
            )
            await page.reload({ waitUntil: 'domcontentloaded' })
            await trigger.waitFor({ state: 'visible', timeout: 20000 })
            await page.waitForTimeout(500)
            const reloaded = await readState()
            await t.assert('persists-after-reload', reloaded.lang === 'ja', JSON.stringify(reloaded))
        },
    },
    {
        id: 'header-user-menu',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const trigger = page.locator(SEL.accountTrigger).first()
            const openMenu = async () => {
                await page.waitForTimeout(500)
                await trigger.click()
                await page.getByRole('menu').waitFor({ state: 'visible', timeout: 5000 })
            }
            await t.assert(
                'trigger-named',
                ((await trigger.getAttribute('aria-label')) ?? '').includes(USER.name),
                await trigger.getAttribute('aria-label'),
            )
            await openMenu()
            const menuText = (await page.getByRole('menu').textContent()) ?? ''
            await t.assert('label-name-email', menuText.includes(USER.name) && menuText.includes(USER.email), menuText.slice(0, 120))
            await page.getByRole('menuitem', { name: T.myPage }).click()
            await page.waitForURL((url) => url.pathname === '/mypage', { timeout: 20000 }).catch(() => {})
            await t.assert('mypage-link', new URL(page.url()).pathname === '/mypage', page.url())
            await openMenu()
            await page.getByRole('menuitem', { name: T.myStorage }).click()
            await page.waitForURL((url) => url.pathname === '/storage', { timeout: 20000 }).catch(() => {})
            await t.assert('storage-link', new URL(page.url()).pathname === '/storage', page.url())
            await card(page, NAME.image)
                .first()
                .waitFor({ state: 'visible', timeout: 30000 })
                .catch(() => {})
            const since = new Date().toISOString()
            await openMenu()
            await page.getByRole('menuitem', { name: T.logout }).click()
            const signOut = await waitForRequests(scope, since, (request) => request.path === '/api/auth/sign-out' && request.method === 'POST')
            await page.waitForURL((url) => url.pathname === '/login', { timeout: 20000 }).catch(() => {})
            await t.assert('logout-request', signOut.length > 0, `${signOut.length} sign-out`)
            await t.assert('logout-redirect', new URL(page.url()).pathname === '/login', page.url())
        },
    },
    {
        id: 'storage-tree-touch',
        widths: (width) => !hasTreeRail(width),
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const root = await treeRoot(page, t.width)
            await treeFolder(page, root, NAME.project).click()
            await t.assert('one-press-opens', await waitCrumb(page, NAME.project), `crumb=${await currentCrumb(page)}`)
            await t.assert('sheet-closes', await isHidden(page.getByRole('dialog', { name: T.folders }), 5000), 'tree sheet')
        },
    },
    {
        id: 'storage-tree',
        widths: (width) => hasTreeRail(width),
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const root = await treeRoot(page, t.width)
            const project = treeFolder(page, root, NAME.project)
            await t.assert(
                'folders-listed',
                (await root.locator('button[aria-expanded]').count()) >= ROOT_FOLDER_COUNT,
                `${await root.locator('button[aria-expanded]').count()} folder nodes`,
            )
            await project.click()
            const nested = treeFolder(page, root, NAME.nested)
            const expanded = (await project.getAttribute('aria-expanded')) === 'true' && (await isVisible(nested, 8000))
            await t.assert('single-click-expands', expanded, `aria-expanded=${await project.getAttribute('aria-expanded')}`)
            await page.waitForTimeout(350)
            await project.click()
            await page.waitForTimeout(300)
            await t.assert(
                'single-click-collapses',
                (await project.getAttribute('aria-expanded')) === 'false' && !(await nested.isVisible().catch(() => false)),
                `aria-expanded=${await project.getAttribute('aria-expanded')}`,
            )
            await page.waitForTimeout(350)
            await project.dblclick()
            const navigated = await waitCrumb(page, NAME.project)
            await t.assert('double-click-opens', navigated, `crumb=${await currentCrumb(page)}`)
            await t.assert(
                'active-node-marked',
                (await project.getAttribute('aria-current')) === 'page',
                `aria-current=${await project.getAttribute('aria-current')}`,
            )
            const fileNode = root.locator('button[aria-pressed]').filter({ has: page.getByText(NAME.treeRootFile, { exact: true }) })
            await fileNode.first().click()
            const detail = detailRoot(page, t.width)
            const detailOpen = await isVisible(detail.getByText(NAME.treeRootFile, { exact: true }), 8000)
            await t.assert('tree-file-opens-detail', detailOpen, `detail=${detailOpen}`)
            const selectedCount = await page
                .locator(SEL.subBar)
                .getByText('1개', { exact: true })
                .isVisible()
                .catch(() => false)
            await t.assert(
                'tree-file-selected-mark',
                (await fileNode.first().getAttribute('aria-pressed')) === 'true' && selectedCount,
                `selection count shown=${selectedCount}`,
            )
        },
    },
    {
        id: 'storage-home-cell',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            let root = await treeRoot(page, t.width)
            const homeCell = () =>
                root
                    .locator('button')
                    .filter({ hasText: new RegExp(`^${T.home}$`) })
                    .first()
            await t.assert(
                'active-at-root',
                (await homeCell().getAttribute('aria-current')) === 'page',
                `aria-current=${await homeCell().getAttribute('aria-current')}`,
            )
            if (hasTreeRail(t.width)) await treeFolder(page, root, NAME.docs).dblclick()
            else await treeFolder(page, root, NAME.docs).click()
            await waitCrumb(page, NAME.docs)
            root = await treeRoot(page, t.width)
            await t.assert(
                'inactive-in-folder',
                (await homeCell().getAttribute('aria-current')) === null,
                `aria-current=${await homeCell().getAttribute('aria-current')}`,
            )
            await homeCell().click()
            await t.assert('returns-to-root', await waitCrumb(page, T.home), `crumb=${await currentCrumb(page)}`)
        },
    },
    {
        id: 'storage-create-folder',
        allowStatus: [409],
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const root = await treeRoot(page, t.width)
            const newFolderButton = root.getByRole('button', { name: T.newFolder, exact: true })
            await newFolderButton.click()
            const dialog = page.getByRole('dialog', { name: T.createTitle })
            await t.assert('dialog-opens', await isVisible(dialog, 5000), 'Dialog 폴더 생성')
            const active = await describeActive(page)
            await t.assert('input-autofocus', active.tag === 'input', JSON.stringify(active))
            const saveButton = dialog.getByRole('button', { name: T.save })
            await t.assert('save-disabled-when-empty', await isOff(saveButton), 'empty name')
            const folderName = 'QA 새 폴더'
            await nameInput(page, T.createTitle).fill(`  ${folderName}  `)
            const since = new Date().toISOString()
            await page.keyboard.press('Enter')
            await t.assert('dialog-closes', await isHidden(dialog, 5000), 'after Enter')
            const posts = await waitForRequests(scope, since, (request) => request.path === '/api/drive/folders' && request.method === 'POST')
            await t.assert(
                'post-request',
                posts.length === 1 && posts[0].body?.name === folderName && posts[0].body?.parentId === null,
                JSON.stringify(posts.map((request) => request.body)),
            )
            await t.assert('success-toast', await isVisible(toast(page, T.folderCreated), 8000), T.folderCreated)
            if (!hasTreeRail(t.width)) await closeTreeSheet(page)
            await t.assert('appears-in-content', await isVisible(card(page, folderName), 10000), folderName)
            const treeNow = await treeRoot(page, t.width)
            await t.assert('appears-in-tree', await isVisible(treeFolder(page, treeNow, folderName), 10000), folderName)
            await treeNow.getByRole('button', { name: T.newFolder, exact: true }).click()
            await nameInput(page, T.createTitle).fill(NAME.docs)
            const dupSince = new Date().toISOString()
            await page.getByRole('dialog', { name: T.createTitle }).getByRole('button', { name: T.save }).click()
            const dup = await waitForRequests(scope, dupSince, (request) => request.path === '/api/drive/folders' && request.method === 'POST')
            const errorToast = page.locator(`${SEL.toast}[data-type=error]`)
            await isVisible(errorToast, 8000)
            const errorText = (await errorToast.allTextContents()).map((text) => text.trim()).join(' | ')
            await t.assert(
                'duplicate-error-toast',
                dup[0]?.status === 409 && errorText.includes(T.folderDuplicate),
                `status=${dup[0]?.status} toast="${errorText}"`,
            )
        },
    },
    {
        id: 'storage-breadcrumb',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            await t.assert('root-current', (await currentCrumb(page)) === T.home, `crumb=${await currentCrumb(page)}`)
            await t.assert('open-project', await openFolderCard(page, t.width, NAME.project), `crumb=${await currentCrumb(page)}`)
            if (!isTouchLayout(t.width)) await page.keyboard.press('Escape')
            await t.assert('open-nested', await openFolderCard(page, t.width, NAME.nested), `crumb=${await currentCrumb(page)}`)
            const crumbs = (await page.locator(`${SEL.crumbNav} li`).allTextContents()).map((text) => text.trim()).filter(Boolean)
            await t.assert('trail', crumbs.join(' > ') === `${T.home} > ${NAME.project} > ${NAME.nested}`, crumbs.join(' > '))
            await page.locator(SEL.crumbNav).getByRole('button', { name: NAME.project, exact: true }).click()
            await t.assert('middle-crumb', await waitCrumb(page, NAME.project), `crumb=${await currentCrumb(page)}`)
            await page.locator(SEL.crumbNav).getByRole('button', { name: T.home, exact: true }).click()
            await t.assert('home-crumb', await waitCrumb(page, T.home), `crumb=${await currentCrumb(page)}`)
        },
    },
    {
        id: 'storage-view-toggle',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const listRadio = page.getByRole('radio', { name: T.listView })
            const gridRadio = page.getByRole('radio', { name: T.gridView })
            await t.assert(
                'grid-default',
                (await gridRadio.getAttribute('aria-checked')) === 'true',
                `grid aria-checked=${await gridRadio.getAttribute('aria-checked')}`,
            )
            await listRadio.click()
            const hasRows = await isVisible(listRow(page, NAME.image), 8000)
            const checkbox = page.getByRole('checkbox', { name: `${NAME.image} 선택` })
            await t.assert(
                'list-shown',
                hasRows && (await listRadio.getAttribute('aria-checked')) === 'true' && (await checkbox.count()) === 1,
                `rows=${hasRows}`,
            )
            const header = (await page.locator(SEL.content).locator('div.sticky').first().textContent()) ?? ''
            await t.assert('list-columns', header.includes(TEXT.columnName) && header.includes(TEXT.columnSize), header)
            const sizeText = (await listRow(page, NAME.pdf).first().textContent()) ?? ''
            await t.assert('row-size-and-date', /KB|MB|B/.test(sizeText) && (t.width < 640 || /\d{4}/.test(sizeText)), sizeText)
            await gridRadio.click()
            await t.assert('grid-back', await isVisible(card(page, NAME.image), 8000), 'cards visible')
        },
    },
    {
        id: 'storage-zoom',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const zoomIn = subBarButton(page, T.zoomIn)
            const zoomOut = subBarButton(page, T.zoomOut)
            const inViewport = async (locator) => {
                const box = await locator.boundingBox()
                return !!box && box.x >= 0 && box.x + box.width <= t.width + 0.5
            }
            await t.assert(
                'buttons-in-viewport',
                (await inViewport(zoomIn)) && (await inViewport(zoomOut)),
                `zoomIn=${JSON.stringify(await zoomIn.boundingBox())}`,
            )
            const iconSize = () =>
                card(page, NAME.project)
                    .first()
                    .locator('span')
                    .first()
                    .boundingBox()
                    .then((box) => box?.width ?? 0)
            const base = await iconSize()
            await zoomIn.click()
            await page.waitForTimeout(200)
            const level4 = await iconSize()
            await zoomIn.click()
            await page.waitForTimeout(200)
            const level5 = await iconSize()
            await t.assert('zoom-in-grows', level4 > base && level5 > level4, `${base} → ${level4} → ${level5}`)
            await t.assert('max-disables', await isOff(zoomIn), 'level 5')
            await t.assert(
                'persisted',
                (await page.evaluate(() => localStorage.getItem('storage-zoom-level'))) === '5',
                String(await page.evaluate(() => localStorage.getItem('storage-zoom-level'))),
            )
            for (let index = 0; index < 4; index += 1) {
                await zoomOut.click()
                await page.waitForTimeout(150)
            }
            const level1 = await iconSize()
            await t.assert('min-disables', (await isOff(zoomOut)) && level1 < base, `level1=${level1}`)
            await page.reload({ waitUntil: 'domcontentloaded' })
            await card(page, NAME.project).first().waitFor({ state: 'visible', timeout: 30000 })
            await page.waitForTimeout(400)
            const reloaded = await iconSize()
            await t.assert('restored-after-reload', Math.abs(reloaded - level1) < 0.5, `${reloaded} vs ${level1}`)
            await page.getByRole('radio', { name: T.listView }).click()
            await page.waitForTimeout(300)
            await t.assert('hidden-in-list', (await subBarButton(page, T.zoomIn).count()) === 0, 'list mode')
        },
    },
    {
        id: 'storage-sort-filter',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const assetQuery = (request) => request.path === '/api/drive/assets' && request.method === 'GET' && request.search.includes('limit=20')
            await page.locator(SEL.pagination).getByRole('button', { name: T.next }).click()
            await page
                .waitForFunction((selector) => document.querySelector(selector)?.textContent.includes('2 / 2'), SEL.pagination, { timeout: 10000 })
                .catch(() => {})
            const sortButton = valueButton(page, T.sort)
            await sortButton.click()
            const byDate = page.getByRole('menuitemradio', { name: TEXT.sortByCreated })
            const descending = page.getByRole('menuitemradio', { name: TEXT.descending })
            await t.assert(
                'default-marked',
                (await byDate.getAttribute('aria-checked')) === 'true' && (await descending.getAttribute('aria-checked')) === 'true',
                'created desc',
            )
            let since = new Date().toISOString()
            await page.getByRole('menuitemradio', { name: TEXT.sortByName }).click()
            let found = await waitForRequests(scope, since, (request) => assetQuery(request) && request.search.includes('sort=name'))
            await t.assert(
                'sort-name-request',
                found.some((request) => request.search.includes('order=desc') && request.search.includes('page=1')),
                found.map((request) => request.search).join(' | ') || 'none',
            )
            await sortButton.click()
            await t.assert(
                'sort-name-marked',
                (await page.getByRole('menuitemradio', { name: TEXT.sortByName }).getAttribute('aria-checked')) === 'true',
                'after reopen',
            )
            since = new Date().toISOString()
            await page.getByRole('menuitemradio', { name: TEXT.ascending }).click()
            found = await waitForRequests(scope, since, (request) => assetQuery(request) && request.search.includes('order=asc'))
            await t.assert(
                'order-asc-request',
                found.some((request) => request.search.includes('sort=name')),
                found.map((request) => request.search).join(' | ') || 'none',
            )
            const filterButton = page.locator(SEL.subBar).getByRole('button', { name: new RegExp(`^${T.filter}`) })
            await filterButton.click()
            since = new Date().toISOString()
            await page.getByRole('menuitemradio', { name: TEXT.filterImages }).click()
            found = await waitForRequests(scope, since, (request) => assetQuery(request) && request.search.includes('kind=image'))
            await t.assert('filter-request', found.length > 0, found.map((request) => request.search).join(' | ') || 'none')
            await page.waitForTimeout(800)
            await t.assert(
                'filter-label',
                (await filterButton.getAttribute('aria-label')) === fill(TEXT.filterLabel, { kind: TEXT.filterImages }),
                String(await filterButton.getAttribute('aria-label')),
            )
            const names = (await page.locator(SEL.content).locator(SEL.card).allTextContents()).map((text) => text.trim())
            const assetNames = names.filter((name) => /\.\w{2,4}/.test(name))
            const nonImages = assetNames.filter((name) => !/\.(png|jpe?g|gif|webp|svg|heic|bmp)/i.test(name))
            await t.assert(
                'filter-applied',
                assetNames.length > 0 && nonImages.length === 0,
                `assets=${assetNames.length} nonImage=${nonImages.slice(0, 3).join(',')}`,
            )
            await filterButton.click()
            since = new Date().toISOString()
            await page.getByRole('menuitemradio', { name: TEXT.filterAll }).click()
            const pdfBack = await isVisible(card(page, NAME.pdf), 10000)
            await t.assert(
                'filter-cleared',
                pdfBack && (await filterButton.getAttribute('aria-label')) === T.filter,
                `label=${await filterButton.getAttribute('aria-label')} pdfVisible=${pdfBack} (cached key, no refetch needed)`,
            )
        },
    },
    {
        id: 'storage-upload',
        allowStatus: [409, 500],
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const uploadButton = subBarButton(page, T.upload)
            const box = await uploadButton.boundingBox()
            await t.assert('button-in-viewport', !!box && box.x + box.width <= t.width + 0.5, JSON.stringify(box))
            const slow = Array.from({ length: 5 }, (_, index) => ({
                name: `slow-clip-${index + 1}.mp4`,
                mimeType: 'video/mp4',
                size: 3 * 1024 * 1024,
            }))
            const specs = [
                ...slow,
                { name: 'done-notes.txt', mimeType: 'text/plain', size: 2048 },
                { name: 'fail-drop.mov', mimeType: 'video/quicktime', size: 128 * 1024 },
                { name: 'dup-contract.pdf', mimeType: 'application/pdf', size: 32 * 1024 },
                { name: 'zero-bytes.txt', mimeType: 'text/plain', size: 0 },
                { name: 'tool.exe', mimeType: 'application/octet-stream', size: 1024 },
            ]
            const since = new Date().toISOString()
            const chooserPromise = page.waitForEvent('filechooser', { timeout: 8000 })
            await uploadButton.click()
            const chooser = await chooserPromise.catch(() => null)
            await t.assert('opens-file-chooser', !!chooser, 'filechooser event')
            if (!chooser) return
            await chooser.setFiles(makeFiles(specs))
            await t.assert('empty-file-toast', await isVisible(toast(page, T.emptyFile), 6000), T.emptyFile)
            await t.assert('blocked-ext-toast', await isVisible(toast(page, T.blockedExt), 6000), T.blockedExt)
            const panel = page.locator(SEL.content)
            await t.assert('pending-label', await isVisible(panel.getByText(T.pending, { exact: true }), 6000), T.pending)
            const percent = await isVisible(panel.getByText(/^\d{1,3}%$/), 6000)
            const progressbar = await isVisible(panel.locator('[data-slot=progress], [role=progressbar]'), 3000)
            await t.assert('uploading-percent-and-bar', percent && progressbar, `percent=${percent} bar=${progressbar}`)
            const rows = await page
                .locator(SEL.content)
                .locator('ul li')
                .filter({ hasText: /slow-clip|done-notes|fail-drop|dup-contract/ })
                .count()
            await t.assert('queued-items', rows === 8, `${rows} rows (validated-out files excluded)`)
            const prepares = await waitForRequests(scope, since, (request) => request.path === '/api/drive/assets/prepare', {
                min: 8,
                timeout: 40000,
            })
            await t.assert(
                'prepare-requests',
                prepares.length === 8 && prepares.some((request) => request.status === 409),
                `${prepares.length} prepare, statuses=${prepares.map((request) => request.status).join(',')}`,
            )
            const uploads = await waitForRequests(scope, since, (request) => request.path === '/upload' && request.status !== null, {
                min: 7,
                timeout: 40000,
            })
            await t.assert(
                'upload-requests',
                uploads.length === 7 && uploads.filter((request) => request.status === 500).length === 1,
                `${uploads.length} uploads, statuses=${uploads.map((request) => request.status).join(',')}`,
            )
            await page
                .waitForFunction(
                    ({ selector, pending }) => !document.querySelector(selector)?.textContent.includes(pending),
                    { selector: SEL.content, pending: T.pending },
                    { timeout: 30000 },
                )
                .catch(() => {})
            await page.waitForTimeout(800)
            await t.assert('success-toast', await isVisible(toast(page, T.uploaded), 4000), T.uploaded)
            await t.assert('duplicate-toast', await isVisible(toast(page, T.duplicateFile), 4000), T.duplicateFile)
            const failedLabels = await panel.locator('ul li').getByText(T.uploadFailed, { exact: true }).count()
            await t.assert('failed-labels', failedLabels === 2, `${failedLabels} x ${T.uploadFailed}`)
            const removeButtons = await panel.getByRole('button', { name: new RegExp(`${fill(TEXT.removeUploadItem, { name: '' })}$`) }).count()
            await t.assert('per-item-remove', removeButtons === 8, `${removeButtons} remove buttons`)
            await panel.getByRole('button', { name: T.clearCompleted }).click()
            await page.waitForTimeout(400)
            const left = (await panel.locator('ul li').allTextContents()).map((text) => text.trim())
            await t.assert('clear-completed', left.length === 2 && left.every((text) => /fail-drop|dup-contract/.test(text)), left.join(' | '))
            await panel.getByRole('button', { name: fill(TEXT.removeUploadItem, { name: 'fail-drop.mov' }) }).click()
            await page.waitForTimeout(300)
            await t.assert('remove-one', (await panel.locator('ul li').count()) === 1, `${await panel.locator('ul li').count()} left`)
            await t.assert('list-refreshed', await isVisible(card(page, 'done-notes.txt'), 10000), 'done-notes.txt card')
        },
    },
    {
        id: 'storage-dropzone',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const since = new Date().toISOString()
            const fired = await page.evaluate((contentSelector) => {
                const zone = document.querySelector(`${contentSelector} > div.relative`)
                if (!zone) return false
                const transfer = new DataTransfer()
                transfer.items.add(new File(['dropped by qa'], 'dropped-qa.txt', { type: 'text/plain' }))
                window.__qaTransfer = transfer
                zone.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer }))
                zone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: transfer }))
                return true
            }, SEL.content)
            await t.assert('zone-found', fired, `${SEL.content} > div.relative`)
            await t.assert('overlay-shown', await isVisible(page.getByText(T.drop, { exact: true }), 4000), T.drop)
            await page.evaluate((contentSelector) => {
                const zone = document.querySelector(`${contentSelector} > div.relative`)
                zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: window.__qaTransfer }))
            }, SEL.content)
            await t.assert('overlay-hidden', await isHidden(page.getByText(T.drop, { exact: true }), 4000), 'after drop')
            const prepares = await waitForRequests(scope, since, (request) => request.path === '/api/drive/assets/prepare')
            await t.assert(
                'upload-started',
                prepares.some((request) => request.body?.originalName === 'dropped-qa.txt'),
                JSON.stringify(prepares.map((request) => request.body?.originalName)),
            )
            await t.assert('appears-in-content', await isVisible(card(page, 'dropped-qa.txt'), 15000), 'dropped-qa.txt card')
        },
    },
    {
        id: 'storage-card-select',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const image = card(page, NAME.image).first()
            await image.click()
            await t.assert(
                'selected',
                (await image.getAttribute('aria-pressed')) === 'true',
                `aria-pressed=${await image.getAttribute('aria-pressed')}`,
            )
            const detail = detailRoot(page, t.width)
            if (!isTouchLayout(t.width)) {
                const isDetailImmediate = await detail
                    .getByText(NAME.image, { exact: true })
                    .first()
                    .isVisible()
                    .catch(() => false)
                await t.assert('detail-deferred-past-double-click-gap', !isDetailImmediate, `detail visible right after click=${isDetailImmediate}`)
            }
            await t.assert(
                hasDetailRail(t.width) ? 'detail-rail' : 'detail-sheet',
                await isVisible(detail.getByText(NAME.image, { exact: true }), 8000),
                hasDetailRail(t.width) ? 'aside' : 'Sheet',
            )
            if (!hasDetailRail(t.width)) await closeDetailSheet(page)
            await t.assert('action-bar-count', await isVisible(page.locator(SEL.subBar).getByText('1개', { exact: true }), 4000), '1개')
            await page.waitForTimeout(300)
            const pdf = card(page, NAME.pdf).first()
            await pdf.click()
            await page.waitForTimeout(300)
            const pressed = await page.locator(SEL.content).locator('button[aria-pressed=true]').count()
            await t.assert(
                'click-replaces-selection',
                (await pdf.getAttribute('aria-pressed')) === 'true' && (await image.getAttribute('aria-pressed')) === 'false' && pressed === 1,
                `pressed=${pressed}`,
            )
            await t.assert('detail-follows', await isVisible(detailRoot(page, t.width).getByText(NAME.pdf, { exact: true }), 6000), NAME.pdf)
            if (!hasDetailRail(t.width)) {
                await closeDetailSheet(page)
                await t.assert('sheet-close-keeps-selection', (await pdf.getAttribute('aria-pressed')) === 'true', '닫기는 상세만 닫는다')
            }
        },
    },
    {
        id: 'storage-detail',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            await card(page, NAME.image).first().click()
            const detail = detailRoot(page, t.width)
            await detail.getByText(NAME.image, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 })
            const text = (await detail.textContent()) ?? ''
            for (const [label, pattern] of [
                ['type', /종류\s*PNG 파일/],
                ['size', /크기\s*[\d.]+\s*(KB|MB|B)/],
                ['mime', /MIME\s*image\/png/],
                ['created', /생성일\s*\d{4}/],
                ['modified', /수정일\s*\d{4}/],
                ['id', /ID\s*\d+/],
            ])
                await t.assert(`row-${label}`, pattern.test(text), text.replace(/\s+/g, ' ').slice(0, 200))
            const previewLoaded = await page
                .waitForFunction(
                    ({ name, rail }) =>
                        [...document.querySelectorAll(rail ? 'main aside[aria-labelledby] img' : '[role=dialog] img')].some(
                            (image) => image.getAttribute('alt') === name && image.complete && image.naturalWidth > 0,
                        ),
                    { name: NAME.image, rail: hasDetailRail(t.width) },
                    { timeout: 10000 },
                )
                .then(() => true)
                .catch(() => false)
            await t.assert('preview-image', previewLoaded, 'img loaded')
            const toggle = detail.getByRole('switch')
            const before = await toggle.getAttribute('aria-checked')
            const since = new Date().toISOString()
            await toggle.click()
            const patches = await waitForRequests(
                scope,
                since,
                (request) => request.method === 'PATCH' && /^\/api\/drive\/assets\/\d+$/.test(request.path),
            )
            const expectedPublic = before !== 'true'
            await t.assert(
                'toggle-request',
                patches.length === 1 && patches[0].body?.isPublic === expectedPublic,
                JSON.stringify(patches.map((request) => request.body)),
            )
            await t.assert('toggle-toast', await isVisible(toast(page, T.visibility), 8000), T.visibility)
            await page.waitForTimeout(400)
            const after = await toggle.getAttribute('aria-checked')
            const stateText = (await detail.textContent()) ?? ''
            const stateLabel = expectedPublic ? T.publicOn : T.publicOff
            await t.assert(
                'toggle-state',
                after === String(expectedPublic) && new RegExp(`${T.togglePublic}\\s*${stateLabel}`).test(stateText),
                `aria-checked ${before} → ${after}`,
            )
            if (hasDetailRail(t.width)) {
                await detail.getByRole('button', { name: T.close }).click()
            } else {
                await closeDetailSheet(page)
            }
            await t.assert('close', await isHidden(detail, 5000), 'detail closed')
            await t.assert(
                'close-keeps-selection',
                (await card(page, NAME.image).first().getAttribute('aria-pressed')) === 'true',
                '닫기는 상세만 닫는다',
            )
            if (isTouchLayout(t.width)) return
            await card(page, NAME.docs).first().click()
            const folderDetail = detailRoot(page, t.width)
            await folderDetail
                .getByText(NAME.docs, { exact: true })
                .first()
                .waitFor({ state: 'visible', timeout: 8000 })
                .catch(() => {})
            const folderText = (await folderDetail.textContent().catch(() => '')) ?? ''
            await t.assert(
                'folder-detail',
                /종류\s*폴더/.test(folderText) && (await folderDetail.getByRole('switch').count()) === 0,
                folderText.replace(/\s+/g, ' ').slice(0, 120),
            )
        },
    },
    {
        id: 'storage-detail-sheet-below-1024',
        widths: (width) => width === 1280,
        run: async (t) => {
            const { page } = await t.open({ width: 900 })
            await gotoStorage(page)
            await card(page, NAME.image).first().click()
            const sheet = page.getByRole('dialog', { name: T.detail })
            await t.assert('sheet-at-900', (await isVisible(sheet, 6000)) && (await page.locator(SEL.detailRail).count()) === 0, 'Sheet, no rail')
            await closeDetailSheet(page)
            await page.keyboard.press('Escape')
            const folder = card(page, NAME.docs).first()
            const box = await folder.boundingBox()
            await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
            const opened = await waitCrumb(page, NAME.docs, 4000)
            const sheetOpen = await sheet.isVisible().catch(() => false)
            await t.assert('folder-double-click-at-900', opened, `crumb=${await currentCrumb(page)} detailSheetOpen=${sheetOpen}`)
        },
    },
    {
        id: 'storage-double-click-real',
        widths: (width) => !isTouchLayout(width),
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const results = []
            for (const name of [NAME.project, NAME.empty, NAME.image]) {
                await page.keyboard.press('Escape')
                await page.waitForTimeout(300)
                if ((await currentCrumb(page)) !== T.home) {
                    await page.locator(SEL.crumbNav).getByRole('button', { name: T.home, exact: true }).click()
                    await waitCrumb(page, T.home)
                }
                await card(page, NAME.image).first().waitFor({ state: 'visible', timeout: 10000 })
                const target = card(page, name).first()
                await target.scrollIntoViewIfNeeded()
                const box = await target.boundingBox()
                await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
                await page.waitForTimeout(700)
                const preview = page.getByRole('dialog', { name })
                const ok = name === NAME.image ? await preview.isVisible().catch(() => false) : (await currentCrumb(page)) === name
                results.push(`${name}:${ok ? 'opened' : 'not-opened'}`)
                await t.assert(
                    `dblclick-${name}`,
                    ok,
                    `crumb=${await currentCrumb(page)} pressed=${await page.locator(SEL.content).locator('button[aria-pressed=true]').allTextContents()}`,
                )
                if (await preview.isVisible().catch(() => false)) await page.keyboard.press('Escape')
            }
        },
    },
    {
        id: 'storage-preview',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const dialog = page.getByRole('dialog', { name: NAME.image })
            const imageLoaded = () =>
                page
                    .waitForFunction(
                        (name) =>
                            [...document.querySelectorAll('[role=dialog] img')].some(
                                (image) => image.getAttribute('alt') === name && image.complete && image.naturalWidth > 0,
                            ),
                        NAME.image,
                        { timeout: 10000 },
                    )
                    .then(() => true)
                    .catch(() => false)
            if (!isTouchLayout(t.width)) {
                await card(page, NAME.image).first().dblclick()
                await t.assert('double-click-opens', (await isVisible(dialog, 6000)) && (await imageLoaded()), 'preview dialog')
                await page.keyboard.press('Escape')
                await t.assert('escape-closes', await isHidden(dialog, 4000), 'Esc')
                await page.waitForTimeout(600)
                const active = await describeActive(page)
                await t.assert('focus-returns-to-card', active.text?.includes(NAME.image), JSON.stringify(active))
            }
            const menu = await openContextMenuOn(page, card(page, NAME.image))
            await menu.getByRole('menuitem', { name: T.preview }).click()
            await t.assert('context-preview-opens', (await isVisible(dialog, 6000)) && (await imageLoaded()), 'via context menu')
            await dialog.getByRole('button', { name: T.close }).click()
            await t.assert('close-button', await isHidden(dialog, 4000), '닫기')
        },
    },
    {
        id: 'storage-mobile-tap',
        widths: (width) => isTouchLayout(width),
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            await card(page, NAME.project).first().click()
            await t.assert('tap-folder-opens', await waitCrumb(page, NAME.project, 6000), `crumb=${await currentCrumb(page)}`)
            await t.assert(
                'tap-folder-no-detail',
                !(await page
                    .getByRole('dialog', { name: T.detail })
                    .isVisible()
                    .catch(() => false)),
                'no detail sheet',
            )
            await page.locator(SEL.crumbNav).getByRole('button', { name: T.home, exact: true }).click()
            await waitCrumb(page, T.home)
            await card(page, NAME.image).first().click()
            await t.assert('tap-file-detail', await isVisible(page.getByRole('dialog', { name: T.detail }), 6000), 'detail sheet')
            await closeDetailSheet(page)
            const viewHidden = !(await page
                .getByRole('radio', { name: T.listView })
                .isVisible()
                .catch(() => false))
            await t.assert(
                'selection-swaps-toolbar',
                viewHidden && (await page.locator(SEL.subBar).getByRole('button', { name: T.deselect }).isVisible()),
                `view cell hidden=${viewHidden}`,
            )
            await page.locator(SEL.subBar).getByRole('button', { name: T.deselect }).click()
            await page.getByRole('radio', { name: T.listView }).click()
            await listRow(page, NAME.docs).first().locator('button:not([role=checkbox])').click()
            await t.assert('tap-folder-row-opens', await waitCrumb(page, NAME.docs, 6000), `crumb=${await currentCrumb(page)}`)
        },
    },
    {
        id: 'storage-list-select',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            await page.getByRole('radio', { name: T.listView }).click()
            await listRow(page, NAME.image).first().waitFor({ state: 'visible', timeout: 8000 })
            const imageBox = page.getByRole('checkbox', { name: `${NAME.image} 선택` })
            await imageBox.click()
            await t.assert(
                'checkbox-checks',
                (await imageBox.getAttribute('aria-checked')) === 'true',
                `aria-checked=${await imageBox.getAttribute('aria-checked')}`,
            )
            await t.assert(
                'checkbox-no-detail',
                !(await detailRoot(page, t.width)
                    .isVisible()
                    .catch(() => false)),
                '체크박스는 상세를 열지 않는다',
            )
            const pdfCell = listRow(page, NAME.pdf).first().locator('label').first()
            await pdfCell.scrollIntoViewIfNeeded()
            const cellBox = await pdfCell.boundingBox()
            await page.mouse.click(cellBox.x + 3, cellBox.y + cellBox.height - 3)
            const pdfChecked = await page.getByRole('checkbox', { name: `${NAME.pdf} 선택` }).getAttribute('aria-checked')
            await t.assert(
                'cell-edge-toggles',
                pdfChecked === 'true',
                `label cell ${Math.round(cellBox.width)}x${Math.round(cellBox.height)} → aria-checked=${pdfChecked}`,
            )
            await t.assert('count-two', await isVisible(page.locator(SEL.subBar).getByText('2개', { exact: true }), 4000), '2개')
            if (!isTouchLayout(t.width)) {
                await listRow(page, NAME.docs).first().locator('button:not([role=checkbox])').click()
                await page.waitForTimeout(400)
                const docsChecked = await page.getByRole('checkbox', { name: `${NAME.docs} 선택`, includeHidden: true }).getAttribute('aria-checked')
                await t.assert(
                    'row-click-toggles-and-details',
                    docsChecked === 'true' && (await isVisible(detailRoot(page, t.width).getByText(NAME.docs, { exact: true }), 6000)),
                    `aria-checked=${docsChecked}`,
                )
                if (!hasDetailRail(t.width)) await closeDetailSheet(page)
            }
            await imageBox.click()
            await t.assert(
                'checkbox-unchecks',
                (await imageBox.getAttribute('aria-checked')) === 'false',
                `aria-checked=${await imageBox.getAttribute('aria-checked')}`,
            )
        },
    },
    {
        id: 'storage-action-bar',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            await card(page, NAME.pdf).first().click()
            if (!hasDetailRail(t.width)) await closeDetailSheet(page)
            const bar = page.locator(SEL.subBar)
            const names = [T.deselect, T.download, T.rename, T.move, T.delete]
            const boxes = await Promise.all(names.map((name) => bar.getByRole('button', { name, exact: true }).boundingBox()))
            const offscreen = names.filter(
                (name, index) => !boxes[index] || boxes[index].x < 0 || boxes[index].x + boxes[index].width > t.width + 0.5,
            )
            await t.assert('actions-visible', offscreen.length === 0, offscreen.length ? `off-viewport: ${offscreen.join(',')}` : names.join(','))
            const since = new Date().toISOString()
            const downloadPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null)
            await bar.getByRole('button', { name: T.download, exact: true }).click()
            const download = await downloadPromise
            const detailRequests = await waitForRequests(scope, since, (request) => request.path.endsWith('/download-url'))
            await t.assert(
                'download',
                !!download && download.suggestedFilename() === NAME.pdf && detailRequests.length > 0,
                `file=${download?.suggestedFilename() ?? '-'} detailRequests=${detailRequests.length}`,
            )
            await bar.getByRole('button', { name: T.rename, exact: true }).click()
            const renameDialog = page.getByRole('dialog', { name: T.rename })
            await t.assert(
                'rename-dialog',
                (await isVisible(renameDialog, 5000)) && (await nameInput(page, T.rename).inputValue()) === NAME.pdf,
                'initial value',
            )
            await page.keyboard.press('Escape')
            await isHidden(renameDialog, 4000)
            if ((await card(page, NAME.pdf).first().getAttribute('aria-pressed')) !== 'true') {
                await card(page, NAME.pdf).first().click()
                if (!hasDetailRail(t.width)) await closeDetailSheet(page)
            }
            await bar.getByRole('button', { name: T.delete, exact: true }).click()
            const alert = page.getByRole('alertdialog')
            await t.assert('delete-confirm', (await isVisible(alert, 5000)) && ((await alert.textContent()) ?? '').includes(NAME.pdf), 'alertdialog')
            await alert.getByRole('button', { name: T.cancel }).click()
            await isHidden(alert, 4000)
            if ((await card(page, NAME.pdf).first().getAttribute('aria-pressed')) !== 'true') {
                await card(page, NAME.pdf).first().click()
                if (!hasDetailRail(t.width)) await closeDetailSheet(page)
            }
            await bar.getByRole('button', { name: T.deselect, exact: true }).click()
            await page.waitForTimeout(300)
            await t.assert(
                'deselect',
                (await page.locator(SEL.content).locator('button[aria-pressed=true]').count()) === 0 &&
                    !(await bar
                        .getByText('1개', { exact: true })
                        .isVisible()
                        .catch(() => false)),
                'cleared',
            )
            await t.assert('toolbar-back', await subBarButton(page, T.upload).isVisible(), 'view toggle cell visible again')
        },
    },
    {
        id: 'storage-context-menu',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            let menu = await openContextMenuOn(page, card(page, NAME.image))
            await t.assert(
                'image-items',
                (await menuItemNames(menu)).join(',') === [T.rename, T.download, T.preview, T.move, T.delete].join(','),
                (await menuItemNames(menu)).join(','),
            )
            await closeMenu(page)
            menu = await openContextMenuOn(page, card(page, NAME.docs))
            await t.assert(
                'folder-items',
                (await menuItemNames(menu)).join(',') === [T.rename, T.move, T.delete].join(','),
                (await menuItemNames(menu)).join(','),
            )
            await closeMenu(page)
            menu = await openContextMenuOn(page, card(page, NAME.pdf))
            await t.assert(
                'file-items',
                (await menuItemNames(menu)).join(',') === [T.rename, T.download, T.move, T.delete].join(','),
                (await menuItemNames(menu)).join(','),
            )
            const since = new Date().toISOString()
            const downloadPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null)
            await menu.getByRole('menuitem', { name: T.download }).click()
            const download = await downloadPromise
            const downloadHits = await waitForRequests(scope, since, (request) => /\/download$/.test(request.path), { timeout: 5000 })
            await t.assert(
                'download',
                !!download && download.suggestedFilename() === NAME.pdf,
                `file=${download?.suggestedFilename() ?? '-'} streamRequests=${downloadHits.length}`,
            )
            await t.assert(
                'menu-selects-item',
                (await card(page, NAME.pdf).first().getAttribute('aria-pressed')) === 'true',
                'the menu acts on the selected item',
            )
            const root = await treeRoot(page, t.width)
            menu = await openContextMenuOn(page, treeFolder(page, root, NAME.project))
            await t.assert(
                'tree-folder-items',
                (await menuItemNames(menu)).join(',') === [T.rename, T.move, T.delete].join(','),
                (await menuItemNames(menu)).join(','),
            )
            await closeMenu(page)
            if (!hasTreeRail(t.width)) await closeTreeSheet(page)
            await page.getByRole('radio', { name: T.listView }).click()
            menu = await openContextMenuOn(page, listRow(page, NAME.image).locator('button:not([role=checkbox])'))
            await t.assert(
                'list-row-items',
                (await menuItemNames(menu)).join(',') === [T.rename, T.download, T.preview, T.move, T.delete].join(','),
                (await menuItemNames(menu)).join(','),
            )
            await menu.getByRole('menuitem', { name: T.delete }).click()
            await t.assert('delete-item-opens-confirm', await isVisible(page.getByRole('alertdialog'), 5000), 'alertdialog')
        },
    },
    {
        id: 'storage-rename',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            let menu = await openContextMenuOn(page, card(page, NAME.image))
            await menu.getByRole('menuitem', { name: T.rename }).click()
            const dialog = page.getByRole('dialog', { name: T.rename })
            await dialog.waitFor({ state: 'visible', timeout: 5000 })
            const input = nameInput(page, T.rename)
            await t.assert('initial-value', (await input.inputValue()) === NAME.image, await input.inputValue())
            await t.assert('input-focused', (await describeActive(page)).tag === 'input', JSON.stringify(await describeActive(page)))
            await input.fill('')
            await t.assert('save-disabled-empty', await isOff(dialog.getByRole('button', { name: T.save })), 'empty')
            const newName = 'hero-renamed.png'
            await input.fill(newName)
            let since = new Date().toISOString()
            await dialog.getByRole('button', { name: T.save }).click()
            await t.assert('dialog-closes', await isHidden(dialog, 5000), 'after save')
            let patches = await waitForRequests(
                scope,
                since,
                (request) => request.method === 'PATCH' && /^\/api\/drive\/assets\/\d+$/.test(request.path),
            )
            await t.assert(
                'asset-patch',
                patches.length === 1 && patches[0].body?.originalName === newName,
                JSON.stringify(patches.map((request) => request.body)),
            )
            await t.assert('asset-toast', await isVisible(toast(page, T.renamed), 8000), T.renamed)
            await t.assert('asset-card-updated', await isVisible(card(page, newName), 10000), newName)
            menu = await openContextMenuOn(page, card(page, NAME.docs))
            await menu.getByRole('menuitem', { name: T.rename }).click()
            await dialog.waitFor({ state: 'visible', timeout: 5000 })
            const folderName = '문서 QA'
            await input.fill(folderName)
            since = new Date().toISOString()
            await input.press('Enter')
            patches = await waitForRequests(scope, since, (request) => request.method === 'PATCH' && request.path === '/api/drive/folders/f-docs')
            await t.assert(
                'folder-patch',
                patches.length === 1 && patches[0].body?.name === folderName,
                JSON.stringify(patches.map((request) => request.body)),
            )
            await t.assert('folder-card-updated', await isVisible(card(page, folderName), 10000), folderName)
            const root = await treeRoot(page, t.width)
            await t.assert('folder-tree-updated', await isVisible(treeFolder(page, root, folderName), 10000), folderName)
        },
    },
    {
        id: 'storage-delete',
        run: async (t) => {
            const { page, scope, context } = await t.open()
            await mockApi(context, '/api/drive/folders', { method: 'POST', body: { name: LOCKED_FOLDER, parentId: null } })
            await gotoStorage(page)
            const menu = await openContextMenuOn(page, card(page, NAME.pdf))
            await menu.getByRole('menuitem', { name: T.delete }).click()
            const alert = page.getByRole('alertdialog')
            await alert.waitFor({ state: 'visible', timeout: 5000 })
            await t.assert('confirm-text', ((await alert.textContent()) ?? '').includes(NAME.pdf), ((await alert.textContent()) ?? '').slice(0, 100))
            let since = new Date().toISOString()
            await alert.getByRole('button', { name: T.delete }).click()
            const band = page
                .locator(SEL.content)
                .locator('[role=status]')
                .filter({ hasText: new RegExp(`${T.deleting}|${T.deleted}`) })
            const bandShown = await isVisible(band, 4000)
            const deletes = await waitForRequests(scope, since, isItemDelete)
            await t.assert(
                'delete-request',
                deletes.length === 1 && deletes[0].body?.assetIds?.length === 1 && deletes[0].body?.folderIds?.length === 0,
                deletes.map((request) => `${request.path}:${request.status}`).join(','),
            )
            await t.assert(
                'band-done-text',
                bandShown && (await isVisible(page.locator(SEL.content).getByText(T.deleted, { exact: true }), 6000)),
                'transfer band',
            )
            await t.assert('band-clears', await isHidden(page.locator(SEL.content).getByText(T.deleted, { exact: true }), 6000), 'after ~2s')
            await t.assert('item-removed', await isHidden(card(page, NAME.pdf), 8000), NAME.pdf)
            await page.getByRole('radio', { name: T.listView }).click()
            await page.getByRole('checkbox', { name: `${NAME.empty} 선택` }).click()
            await page.getByRole('checkbox', { name: `${LOCKED_FOLDER} 선택` }).click()
            await page.locator(SEL.subBar).getByRole('button', { name: T.delete, exact: true }).click()
            await alert.waitFor({ state: 'visible', timeout: 5000 })
            await t.assert('multi-confirm-text', ((await alert.textContent()) ?? '').includes('2'), ((await alert.textContent()) ?? '').slice(0, 100))
            since = new Date().toISOString()
            await alert.getByRole('button', { name: T.delete }).click()
            const partial = T.partialFail(1, 2)
            const partialBand = await isVisible(page.locator(SEL.content).locator('[role=status]').filter({ hasText: partial }), 8000)
            await t.assert('partial-failure-band', partialBand, partial)
            await t.assert('partial-failure-toast', await isVisible(toast(page, partial), 6000), partial)
            const multi = await requestsSince(scope, since, isItemDelete)
            await t.assert(
                'one-request',
                multi.length === 1 && multi[0].body?.folderIds?.length === 2,
                multi.map((request) => `${request.path}:${request.status}`).join(','),
            )
        },
    },
    {
        id: 'storage-pagination',
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const nav = page.locator(SEL.pagination)
            await t.assert(
                'shown',
                (await isVisible(nav, 5000)) && ((await nav.textContent()) ?? '').includes('1 / 2'),
                (await nav.textContent()) ?? '-',
            )
            await t.assert('prev-disabled-first', await isOff(nav.getByRole('button', { name: T.prev })), '이전 disabled')
            const since = new Date().toISOString()
            await nav.getByRole('button', { name: T.next }).click()
            const found = await waitForRequests(
                scope,
                since,
                (request) => request.path === '/api/drive/assets' && request.search.includes('page=2') && request.search.includes('limit=20'),
            )
            await page
                .waitForFunction((selector) => document.querySelector(selector)?.textContent.includes('2 / 2'), SEL.pagination, { timeout: 8000 })
                .catch(() => {})
            await t.assert(
                'next',
                found.length > 0 && ((await nav.textContent()) ?? '').includes('2 / 2') && (await isOff(nav.getByRole('button', { name: T.next }))),
                (await nav.textContent()) ?? '-',
            )
            await card(page, NAME.project).first().waitFor({ state: 'visible', timeout: 8000 })
            if (!isTouchLayout(t.width)) await card(page, NAME.project).first().click()
            await page.keyboard.press('Control+a')
            await page.waitForTimeout(300)
            const pressed = await page.locator(SEL.content).locator('button[aria-pressed=true]').count()
            await page.keyboard.press('Delete')
            const alert = page.getByRole('alertdialog')
            const alertOpen = await isVisible(alert, 5000)
            await t.assert('select-page-two', alertOpen && pressed === ROOT_FOLDER_COUNT + 10, `pressed=${pressed}`)
            if (!alertOpen) return
            await alert.getByRole('button', { name: T.delete }).click()
            await page
                .locator(SEL.content)
                .getByText(T.deleted, { exact: true })
                .waitFor({ state: 'visible', timeout: 30000 })
                .catch(() => {})
            await page.waitForTimeout(1200)
            await t.assert('moves-to-last-page', await isVisible(card(page, NAME.image), 10000), (await nav.textContent().catch(() => '')) ?? '')
        },
    },
    {
        id: 'storage-shortcuts',
        widths: (width) => !isTouchLayout(width),
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const pressedCount = () => page.locator(SEL.content).locator('button[aria-pressed=true]').count()
            await card(page, NAME.image).first().click()
            await page.keyboard.press('Escape')
            await page.waitForTimeout(300)
            await t.assert(
                'escape-clears',
                (await pressedCount()) === 0 &&
                    !(await page
                        .locator(SEL.detailRail)
                        .isVisible()
                        .catch(() => false)),
                `pressed=${await pressedCount()}`,
            )
            await page.keyboard.press('Control+a')
            await page.waitForTimeout(300)
            const all = await page.locator(SEL.content).locator(SEL.card).count()
            const selected = await pressedCount()
            await t.assert(
                'select-all',
                selected === all &&
                    selected === ROOT_FOLDER_COUNT + PAGE_SIZE &&
                    (await isVisible(page.locator(SEL.subBar).getByText(`${selected}개`, { exact: true }), 3000)),
                `${selected}/${all}`,
            )
            const textSelection = await page.evaluate(() => String(window.getSelection()).length)
            await t.assert('select-all-prevents-text-selection', textSelection === 0, `selection length=${textSelection}`)
            await page.keyboard.press('Escape')
            await card(page, NAME.pdf).first().click()
            await page.keyboard.press('F2')
            const renameDialog = page.getByRole('dialog', { name: T.rename })
            await t.assert('f2-rename', await isVisible(renameDialog, 4000), 'rename dialog')
            await page.keyboard.press('Backspace')
            await t.assert(
                'input-ignores-shortcuts',
                !(await page
                    .getByRole('alertdialog')
                    .isVisible()
                    .catch(() => false)),
                'Backspace in input',
            )
            await page.keyboard.press('Escape')
            await isHidden(renameDialog, 4000)
            const afterEscape = await pressedCount()
            await t.assert('dialog-escape-keeps-selection', afterEscape === 1, `pressed after Esc=${afterEscape}`)
            if (afterEscape === 0) await card(page, NAME.pdf).first().click()
            await page.keyboard.press('Delete')
            const alert = page.getByRole('alertdialog')
            await t.assert('delete-key', await isVisible(alert, 4000), 'alertdialog')
            await alert.getByRole('button', { name: T.cancel }).click()
            await isHidden(alert, 4000)
            if ((await pressedCount()) === 0) await card(page, NAME.pdf).first().click()
            await page.keyboard.press('Backspace')
            await t.assert('backspace-key', await isVisible(alert, 4000), 'alertdialog')
            await alert.getByRole('button', { name: T.cancel }).click()
        },
    },
    {
        id: 'storage-drag-move',
        widths: (width) => hasTreeRail(width),
        run: async (t) => {
            const { page, scope } = await t.open()
            await gotoStorage(page)
            const tree = page.locator(SEL.tree)
            const highlighted = () =>
                page.evaluate(
                    (selector) =>
                        [...document.querySelectorAll(`${selector} button[aria-expanded]`)]
                            .filter((button) => button.className.includes('ring-signal'))
                            .map((button) => button.textContent.trim()),
                    SEL.tree,
                )
            const drag = async (sourceName, targetName, { aimOverlayTop = false } = {}) => {
                const source = await card(page, sourceName).first().boundingBox()
                const target = await treeFolder(page, tree, targetName).first().boundingBox()
                const start = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
                const end = { x: target.x + target.width / 2, y: aimOverlayTop ? target.y + source.height / 2 : target.y + target.height / 2 }
                await page.mouse.move(start.x, start.y)
                await page.mouse.down()
                const steps = 20
                for (let step = 1; step <= steps; step += 1) {
                    await page.mouse.move(start.x + ((end.x - start.x) * step) / steps, start.y + ((end.y - start.y) * step) / steps)
                    await page.waitForTimeout(16)
                }
                await page.waitForTimeout(200)
                const hover = await highlighted()
                const overlay = await page.evaluate(
                    (name) =>
                        [...document.querySelectorAll('div')]
                            .find((element) => element.textContent.trim() === name && getComputedStyle(element).position === 'fixed')
                            ?.getBoundingClientRect()
                            .toJSON() ?? null,
                    sourceName,
                )
                await page.mouse.up()
                return { hover, overlay, pointer: end }
            }
            let since = new Date().toISOString()
            const natural = await drag(NAME.image, 'Design Assets')
            let moves = await waitForRequests(scope, since, isItemMove)
            await t.assert('drag-overlay', !!natural.overlay, `overlay=${JSON.stringify(natural.overlay)}`)
            await t.assert(
                'drop-target-under-pointer',
                natural.hover.join(',') === 'Design Assets' && moves[0]?.body?.targetFolderId === 'f-design',
                `pointer on "Design Assets" (y=${Math.round(natural.pointer.y)}) → highlighted=${natural.hover.join(',') || '-'} POST=${JSON.stringify(moves.map((request) => request.body))} overlay=${natural.overlay ? `${Math.round(natural.overlay.width)}x${Math.round(natural.overlay.height)}@y${Math.round(natural.overlay.y)}` : '-'}`,
            )
            await t.assert('move-toast', moves.length === 1 && (await isVisible(toast(page, T.moved), 8000)), T.moved)
            await t.assert('asset-leaves-root', await isHidden(card(page, NAME.image), 10000), NAME.image)
            await page.waitForTimeout(800)
            since = new Date().toISOString()
            const aimed = await drag(NAME.pdf, NAME.docs, { aimOverlayTop: true })
            moves = await waitForRequests(scope, since, isItemMove)
            await t.assert(
                'asset-move-request',
                moves.length === 1 && moves[0].body?.targetFolderId === 'f-docs',
                `aimed overlay top at row → highlighted=${aimed.hover.join(',')} POST=${JSON.stringify(moves.map((request) => request.body))}`,
            )
            await page.waitForTimeout(800)
            since = new Date().toISOString()
            const folderDrag = await drag(NAME.empty, NAME.docs, { aimOverlayTop: true })
            const folderMove = await waitForRequests(scope, since, isItemMove)
            await t.assert(
                'folder-move-request',
                folderMove.length === 1 && folderMove[0].body?.folderIds?.[0] === 'f-empty' && folderMove[0].body?.targetFolderId === 'f-docs',
                `highlighted=${folderDrag.hover.join(',')} PATCH=${JSON.stringify(folderMove.map((request) => request.body))}`,
            )
        },
    },
    {
        id: 'storage-loading-empty',
        run: async (t) => {
            const { page, context } = await t.open()
            await gotoStorage(page)
            await t.assert(
                'empty-folder',
                (await openFolderCard(page, t.width, NAME.empty)) &&
                    (await isVisible(page.locator(SEL.content).getByText(T.empty, { exact: true }), 8000)),
                T.empty,
            )
            await t.assert('empty-no-pagination', (await page.locator(SEL.pagination).count()) === 0, 'no pagination bar')
            await page.locator(SEL.crumbNav).getByRole('button', { name: T.home, exact: true }).click()
            await waitCrumb(page, T.home)
            await card(page, NAME.project).first().waitFor({ state: 'visible', timeout: 10000 })
            await setSwitches(context, { mock_delay: 2500, mock_delay_on: 'assets' })
            if (isTouchLayout(t.width)) await card(page, NAME.project).first().click()
            else await card(page, NAME.project).first().dblclick()
            const skeleton = await isVisible(page.locator(SEL.contentStatus), 2000)
            await t.assert('content-skeleton', skeleton, SEL.contentStatus)
            await clearSwitches(context, ['mock_delay', 'mock_delay_on'])
            await t.assert('loaded-after-delay', await isVisible(card(page, '프로젝트 개요.md'), 15000), '프로젝트 개요.md')
        },
    },
    {
        id: 'storage-load-error',
        run: async (t) => {
            const { page, context } = await t.open()
            await gotoStorage(page)
            await setSwitches(context, { mock_fail: 'assets' })
            await openFolderCard(page, t.width, NAME.docs)
            const alert = page.locator(SEL.content).getByText(T.loadError, { exact: true })
            await t.assert('content-error', await isVisible(alert, 15000), T.loadError)
            await clearSwitches(context, ['mock_fail'])
            await page.locator(SEL.content).getByRole('button', { name: T.retry }).click()
            await t.assert('content-retry', await isVisible(card(page, '이력서_2026.pdf'), 12000), '이력서_2026.pdf')
            const fresh = await t.open({ cookies: { mock_fail: 'folders' } })
            await fresh.page.goto(`${BASE}/storage`, { waitUntil: 'domcontentloaded', timeout: 60000 })
            const treeRootNode = await treeRoot(fresh.page, t.width)
            const treeError = treeRootNode.getByText(T.loadError, { exact: true })
            await t.assert('tree-error', await isVisible(treeError, 20000), T.loadError)
            await clearSwitches(fresh.context, ['mock_fail'])
            await treeRootNode.getByRole('button', { name: T.retry }).click()
            await t.assert('tree-retry', await isVisible(treeFolder(fresh.page, treeRootNode, NAME.project), 12000), NAME.project)
        },
    },
    {
        id: 'mypage-profile',
        run: async (t) => {
            const { page, scope } = await t.open()
            await page.goto(`${BASE}/mypage`, { waitUntil: 'domcontentloaded', timeout: 60000 })
            const input = page.locator('main input:not([type=email])')
            await input.waitFor({ state: 'visible', timeout: 30000 })
            await settle(page, 300, 4000)
            const mainText = (await page.locator('main').textContent()) ?? ''
            await t.assert(
                'profile-shown',
                mainText.includes(USER.name) && mainText.includes(USER.email) && mainText.includes(T.profileEdit),
                mainText.slice(0, 120),
            )
            await t.assert('name-initial', (await input.inputValue()) === USER.name, await input.inputValue())
            await t.assert(
                'email-disabled',
                (await page.locator('main input[type=email]').inputValue()) === USER.email &&
                    (await page.locator('main input[type=email]').isDisabled()),
                'email',
            )
            const save = page.locator('main').getByRole('button', { name: T.save })
            await t.assert('save-disabled-unchanged', await isOff(save), 'unchanged')
            await input.fill(`  ${USER.name}  `)
            await t.assert('save-disabled-whitespace-only-change', await isOff(save), 'trim equal')
            await input.fill('   ')
            await save.click()
            await t.assert('blank-refused', await isVisible(page.getByText(T.nameRequired, { exact: true }), 4000), T.nameRequired)
            const newName = 'QA 새 이름'
            await input.fill(newName)
            await t.assert('save-enabled-dirty', !(await isOff(save)), 'dirty')
            const since = new Date().toISOString()
            await save.click()
            const updates = await waitForRequests(scope, since, (request) => request.path === '/api/auth/update-user')
            await t.assert(
                'update-request',
                updates.length === 1 && updates[0].body?.name === newName,
                JSON.stringify(updates.map((request) => request.body)),
            )
            await t.assert('success-toast', await isVisible(toast(page, T.profileSaved), 8000), T.profileSaved)
            await page.waitForTimeout(1500)
            const heading = (await page.locator('main section h2').first().textContent()) ?? ''
            await t.assert('session-refreshed', heading.trim() === newName && (await isOff(save)), `h2=${heading.trim()}`)
        },
    },
    {
        id: 'login',
        run: async (t) => {
            const anon = await t.open({ isSignedIn: false })
            await anon.page.goto(`${BASE}/storage`, { waitUntil: 'domcontentloaded', timeout: 60000 })
            await anon.page.waitForURL((url) => url.pathname === '/login', { timeout: 20000 }).catch(() => {})
            await t.assert('guard-redirect', new URL(anon.page.url()).pathname === '/login', anon.page.url())
            for (const provider of ['github', 'google']) {
                const { page, scope } = await t.open({ isSignedIn: false })
                await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded', timeout: 60000 })
                const button = page.getByRole('button', { name: provider === 'github' ? 'GitHub' : 'Google' })
                await button.waitFor({ state: 'visible', timeout: 20000 })
                await settle(page, 300, 4000)
                const since = new Date().toISOString()
                await button.click()
                const requests = await waitForRequests(scope, since, (request) => request.path === '/api/auth/sign-in/social')
                await t.assert(
                    `${provider}-request`,
                    requests.length === 1 && requests[0].body?.provider === provider && requests[0].body?.callbackURL === `${BASE}/storage`,
                    JSON.stringify(requests.map((request) => request.body)),
                )
            }
        },
    },
    {
        id: 'not-found',
        allowStatus: [404],
        run: async (t) => {
            const { page } = await t.open({ isSignedIn: false })
            const response = await page.goto(`${BASE}/qa-missing-page`, { waitUntil: 'domcontentloaded', timeout: 60000 })
            const link = page.getByRole('link', { name: T.goHome })
            await link.waitFor({ state: 'visible', timeout: 20000 })
            await t.assert('status-404', response?.status() === 404, String(response?.status()))
            await t.assert('message', await isVisible(page.getByText(T.notFound, { exact: true }), 3000), T.notFound)
            await link.click()
            await page.waitForURL((url) => url.pathname === '/', { timeout: 20000 }).catch(() => {})
            await t.assert('home-link', new URL(page.url()).pathname === '/', page.url())
        },
    },
    {
        id: 'keyboard-tab-order',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const visits = []
            const badRings = []
            const clipped = []
            for (let index = 0; index < 90; index += 1) {
                await page.keyboard.press('Tab')
                await page.waitForTimeout(40)
                const region = await regionOf(page)
                const active = await describeActive(page)
                const ring = await focusIndicator(page)
                visits.push({ region, label: active.label ?? active.text, ring })
                if (ring && ring.count !== 1)
                    badRings.push(
                        `${region}:${active.label ?? active.text} count=${ring.count} outline=${ring.outline} rings=${ring.rings.join(' / ')}`,
                    )
                if (ring?.clippedBy) clipped.push(`${region}:${active.label ?? active.text} by ${ring.clippedBy}`)
                if (region === 'card') break
            }
            const order = visits.map((visit) => visit.region).filter((region, index, list) => index === 0 || list[index - 1] !== region)
            const expected = hasTreeRail(t.width) ? ['header', 'tree', 'sub-bar', 'card'] : ['header', 'sub-bar', 'card']
            await t.assert(
                'regions-reached',
                expected.every((region) => order.includes(region)),
                `order=${order.join(' → ')} (${visits.length} tabs)`,
            )
            await t.assert('order', order.filter((region) => expected.includes(region)).join(',') === expected.join(','), order.join(' → '))
            await t.assert('single-indicator', badRings.length === 0, badRings.slice(0, 6).join(' | ') || `${visits.length} stops all single`)
            await t.assert('indicator-not-clipped', clipped.length === 0, clipped.slice(0, 8).join(' | ') || 'none clipped')
            t.detail('tab-stops', visits.map((visit) => `${visit.region}:${(visit.label ?? '').slice(0, 18)}`).join(' / '))
        },
    },
    {
        id: 'keyboard-focus-restore',
        run: async (t) => {
            const { page } = await t.open()
            await gotoStorage(page)
            const accountTrigger = page.locator(SEL.accountTrigger).first()
            await accountTrigger.focus()
            await page.keyboard.press('Enter')
            await page.getByRole('menu').waitFor({ state: 'visible', timeout: 5000 })
            await page.waitForTimeout(400)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(600)
            await t.assert(
                'user-menu',
                (await describeActive(page)).label?.startsWith(T.account) === true,
                JSON.stringify(await describeActive(page)),
            )
            const sortButton = valueButton(page, T.sort)
            await sortButton.focus()
            await page.keyboard.press('Enter')
            await page.getByRole('menu').waitFor({ state: 'visible', timeout: 5000 })
            await page.waitForTimeout(400)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(600)
            await t.assert('sort-menu', (await describeActive(page)).label?.startsWith(T.sort) === true, JSON.stringify(await describeActive(page)))
            const root = await treeRoot(page, t.width)
            const newFolderButton = root.getByRole('button', { name: T.newFolder, exact: true })
            await newFolderButton.focus()
            await page.keyboard.press('Enter')
            const createDialog = page.getByRole('dialog', { name: T.createTitle })
            await createDialog.waitFor({ state: 'visible', timeout: 5000 })
            await page.waitForTimeout(400)
            await page.keyboard.press('Escape')
            await isHidden(createDialog, 4000)
            await page.waitForTimeout(600)
            await t.assert('create-folder-dialog', (await describeActive(page)).text === T.newFolder, JSON.stringify(await describeActive(page)))
            if (!hasTreeRail(t.width)) {
                await page.waitForTimeout(400)
                await page.keyboard.press('Escape')
                await page
                    .getByRole('dialog', { name: T.folders })
                    .waitFor({ state: 'hidden', timeout: 4000 })
                    .catch(() => {})
                await page.waitForTimeout(600)
                await t.assert('tree-sheet', (await describeActive(page)).label === T.openTree, JSON.stringify(await describeActive(page)))
            }
            const pdf = card(page, NAME.pdf).first()
            await pdf.focus()
            await page.keyboard.press('Enter')
            await page.waitForTimeout(400)
            if (!hasDetailRail(t.width)) {
                const sheet = page.getByRole('dialog', { name: T.detail })
                await sheet.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
                await sheet.getByRole('button', { name: T.close }).click()
                await sheet.waitFor({ state: 'hidden', timeout: 4000 }).catch(() => {})
                await page.waitForTimeout(600)
                await t.assert('detail-sheet', (await describeActive(page)).text?.includes(NAME.pdf), JSON.stringify(await describeActive(page)))
                await pdf.focus()
            }
            await page.keyboard.press('F2')
            const renameDialog = page.getByRole('dialog', { name: T.rename })
            const renameOpen = await isVisible(renameDialog, 4000)
            await page.waitForTimeout(400)
            await page.keyboard.press('Escape')
            await isHidden(renameDialog, 4000)
            await page.waitForTimeout(600)
            await t.assert(
                'rename-dialog',
                renameOpen && (await describeActive(page)).text?.includes(NAME.pdf),
                `open=${renameOpen} active=${JSON.stringify(await describeActive(page))}`,
            )
        },
    },
]

// ---------------------------------------------------------------------------------------------------------------------

const runCheck = async (browser, check, width) => {
    const contexts = []
    let lastPage = null
    const messages = []
    const subs = []
    const shotNames = []
    const t = {
        width,
        open: async (options = {}) => {
            const context = await openContext(browser, {
                width: options.width ?? width,
                theme: options.theme ?? THEME,
                isSignedIn: options.isSignedIn ?? true,
                cookies: options.cookies ?? {},
                allowStatus: check.allowStatus ?? [],
            })
            contexts.push(context)
            const page = await context.newPage()
            page.setDefaultTimeout(15000)
            messages.push(watchConsole(page))
            lastPage = page
            return { context, page, scope: context.qa.scope }
        },
        assert: async (name, pass, detail = '') => {
            subs.push({ name, status: pass ? 'PASS' : 'FAIL', detail })
            if (!pass && lastPage && shotNames.length < 3) {
                const file = `${SHOTS}${check.id}-${width}-${name.replace(/[^\w.-]+/g, '_')}.png`
                shotNames.push(
                    await lastPage
                        .screenshot({ path: file })
                        .then(() => file)
                        .catch(() => null),
                )
            }
        },
        detail: (name, detail) => subs.push({ name, status: 'INFO', detail }),
    }
    const started = Date.now()
    try {
        let timer
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(`timeout ${CHECK_TIMEOUT_MS}ms`)), CHECK_TIMEOUT_MS)
        })
        await Promise.race([check.run(t), timeout]).finally(() => clearTimeout(timer))
    } catch (error) {
        subs.push({ name: 'error', status: 'FAIL', detail: String(error).split('\n').slice(0, 3).join(' ').slice(0, 400) })
        if (lastPage) {
            const file = `${SHOTS}${check.id}-${width}-error.png`
            shotNames.push(
                lastPage
                    .screenshot({ path: file })
                    .then(() => file)
                    .catch(() => null),
            )
        }
    }
    const shots = (await Promise.all(shotNames)).filter(Boolean)
    const errors = messages.flatMap((list) => consoleErrors(list)).map((message) => `${message.type}: ${message.text.slice(0, 160)}`)
    const blocked = contexts.flatMap((context) => context.qa.blocked).filter((entry) => entry.type !== 'image' && entry.type !== 'font')
    for (const context of contexts) await context.close().catch(() => {})
    const status = subs.some((sub) => sub.status === 'FAIL') ? 'FAIL' : 'PASS'
    return {
        id: check.id,
        width,
        status,
        ms: Date.now() - started,
        subs,
        shots,
        consoleErrors: [...new Set(errors)].slice(0, 6),
        blocked: blocked.slice(0, 4),
    }
}

const browser = await launchBrowser()
const health = await fetch(`${MOCK}/__mock/health`)
    .then((response) => response.ok)
    .catch(() => false)
if (!health) {
    console.error('모의 hub 가 답하지 않는다. sh start-servers.sh storage 를 먼저 실행한다')
    process.exit(2)
}
const jobs = []
for (const width of WIDTHS)
    for (const check of CHECKS) if ((!check.widths || check.widths(width)) && (!ONLY || new RegExp(ONLY).test(check.id))) jobs.push({ check, width })
const queue = [...jobs]
const worker = async () => {
    while (queue.length) {
        const job = queue.shift()
        const result = await runCheck(browser, job.check, job.width)
        results.push(result)
        const failed = result.subs.filter((sub) => sub.status === 'FAIL')
        console.log(
            `${result.status} ${result.id} @${result.width} (${result.ms}ms)${
                failed.length
                    ? ` — ${failed
                          .map((sub) => `${sub.name}: ${sub.detail}`)
                          .join(' || ')
                          .slice(0, 600)}`
                    : ''
            }`,
        )
    }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
await browser.close()

results.sort((a, b) => a.id.localeCompare(b.id) || b.width - a.width)
const lines = results.flatMap((result) => [
    `${result.status} ${result.id} @${result.width}`,
    ...result.subs.map((sub) => `    ${sub.status} ${sub.name} — ${sub.detail}`),
    ...(result.consoleErrors.length ? [`    INFO console-errors — ${result.consoleErrors.join(' | ')}`] : []),
    ...(result.shots.length ? [`    INFO shots — ${result.shots.join(' ')}`] : []),
])
const subTotals = results.flatMap((result) => result.subs).reduce((totals, sub) => ({ ...totals, [sub.status]: (totals[sub.status] ?? 0) + 1 }), {})
const summary = `checks=${results.length} pass=${results.filter((result) => result.status === 'PASS').length} fail=${results.filter((result) => result.status === 'FAIL').length} | asserts pass=${subTotals.PASS ?? 0} fail=${subTotals.FAIL ?? 0} info=${subTotals.INFO ?? 0}`
writeFileSync(getOutputPath(SITE, `${OUT}.json`), JSON.stringify({ summary, results }, null, 2))
writeFileSync(getOutputPath(SITE, `${OUT}-lines.txt`), `${summary}\n${lines.join('\n')}\n`)
console.log(summary)
if (results.some((result) => result.status === 'FAIL')) process.exitCode = 1
