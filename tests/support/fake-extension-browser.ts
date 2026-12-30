import { mock } from 'bun:test'
import type { BrowserTab, ExtensionBrowser } from '@shared/memo/lib/extension-browser'

type FakeOptions = { stored?: Record<string, unknown>; tab?: BrowserTab; readPage?: () => unknown }

/** Plays the part of the browser that an extension talks to. */
export const setUpFakeExtensionBrowser = ({ stored = {}, tab = { id: 7, url: 'https://example.com/a' }, readPage }: FakeOptions = {}) => {
    const kept = new Map(Object.entries(stored))
    const opened: string[] = []
    const badges: string[] = []
    const menu: { id: string; title: string }[] = []
    const listeners: { install: (() => void)[]; click: ((info: { menuItemId: string | number }, tab?: BrowserTab) => void)[] } = {
        install: [],
        click: [],
    }
    const openOptionsPage = mock(async () => undefined)
    const browser: ExtensionBrowser = {
        storage: {
            local: {
                get: async (keys) => Object.fromEntries(keys.flatMap((key) => (kept.has(key) ? [[key, kept.get(key)]] : []))),
                set: async (values) => Object.entries(values).forEach(([key, value]) => kept.set(key, value)),
                remove: async (key) => void kept.delete(key),
            },
        },
        tabs: {
            query: async () => [tab],
            create: async ({ url }) => {
                opened.push(url)
                return {}
            },
        },
        scripting: {
            executeScript: async ({ func }) => {
                if (readPage === undefined) return [{ result: func() }]
                return [{ result: readPage() as ReturnType<typeof func> }]
            },
        },
        runtime: { openOptionsPage, getURL: (path) => `/${path}`, onInstalled: { addListener: (listen) => listeners.install.push(listen) } },
        i18n: { getUILanguage: () => 'ko-KR' },
        action: {
            setBadgeText: async ({ text }) => void badges.push(text),
            setBadgeBackgroundColor: async () => undefined,
            setTitle: async () => undefined,
        },
        contextMenus: {
            create: ({ id, title }) => void menu.push({ id, title }),
            removeAll: async () => undefined,
            onClicked: { addListener: (listen) => listeners.click.push(listen) },
        },
    }
    Object.assign(globalThis, { chrome: browser })
    return { kept, opened, badges, menu, listeners, openOptionsPage }
}
