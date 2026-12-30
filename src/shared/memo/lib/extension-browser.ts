export type BrowserTab = { id?: number; url?: string; title?: string }

/** The part of the browser that the clipper needs. Chrome, Edge and Whale all have it under this name. */
export type ExtensionBrowser = {
    storage: {
        local: {
            get: (keys: readonly string[]) => Promise<Record<string, unknown>>
            set: (values: Record<string, unknown>) => Promise<void>
            remove: (key: string) => Promise<void>
        }
    }
    tabs: {
        query: (filter: { active: boolean; currentWindow: boolean }) => Promise<readonly BrowserTab[]>
        create: (tab: { url: string }) => Promise<BrowserTab>
    }
    scripting: {
        /** `func` is sent as text, so it can use nothing from outside of itself. */
        executeScript: <Result>(injection: { target: { tabId: number }; func: () => Result }) => Promise<readonly { result?: Result }[]>
    }
    runtime: { openOptionsPage: () => Promise<void>; getURL: (path: string) => string; onInstalled: { addListener: (listen: () => void) => void } }
    i18n: { getUILanguage: () => string }
    action: {
        setBadgeText: (badge: { text: string; tabId?: number }) => Promise<void>
        setBadgeBackgroundColor: (badge: { color: string }) => Promise<void>
        setTitle: (title: { title: string; tabId?: number }) => Promise<void>
    }
    contextMenus: {
        create: (item: { id: string; title: string; contexts: readonly ('selection' | 'page')[] }) => void
        removeAll: () => Promise<void>
        onClicked: { addListener: (listen: (info: { menuItemId: string | number }, tab?: BrowserTab) => void) => void }
    }
}

declare const chrome: ExtensionBrowser

export const getExtensionBrowser = () => chrome
