import { afterEach, mock } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

const TEST_URL = 'http://localhost:3000/'
/** The default of one second is too short for a screen that loads its parts while many tests run beside it. */
const WAIT_LIMIT_MS = 10_000
const ADDRESS_ENV_NAME = /(?:_SITE_URL|HUB_API_URL|HUB_UPLOAD_URL)$/

Object.keys(process.env)
    .filter((name) => ADDRESS_ENV_NAME.test(name))
    .forEach((name) => delete process.env[name])

mock.module('server-only', () => ({}))

GlobalRegistrator.register({ url: TEST_URL, settings: { navigation: { disableChildFrameNavigation: true } } })

const { cleanup, configure } = await import('@testing-library/react')

configure({ asyncUtilTimeout: WAIT_LIMIT_MS })

afterEach(cleanup)
