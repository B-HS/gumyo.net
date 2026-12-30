export const SERVICE_WORKER_PATH = '/sw.js'
/** Where the service worker keeps the page of the app. It names the user, so signing out deletes it. */
export const SHELL_CACHE_NAME = 'memo-shell'
/** Where the app leaves what the service worker needs to show a notification while no page is open. */
export const PUSH_CACHE_NAME = 'memo-push'
export const PUSH_CONFIG_PATH = '/push-config'
/** What the service worker says to a page when the user presses a notification. */
export const OPEN_MESSAGE_TYPE = 'memo-open'
/** Where the site has what PDFs without their own letters need. `scripts/memo/build-pwa.ts` puts it there. */
export const PDF_ASSETS_PATH = '/pdf'
