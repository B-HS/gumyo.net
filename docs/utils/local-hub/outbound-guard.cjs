'use strict'

const dns = require('node:dns/promises')
const http = require('node:http')
const https = require('node:https')
const { syncBuiltinESMExports } = require('node:module')

const SERVICES_URL = process.env.LOCAL_HUB_SERVICES_URL
const LOCAL_HOST = /^(?:(?:.+\.)?localhost|127\.0\.0\.1|\[?::1\]?)$/
const OBJECT_STORAGE_HOST = /^(?:(.+)\.)?[^.]+\.r2\.cloudflarestorage\.com$/
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
const RESOLVED_HOSTS = ['localhost', ...FONT_HOSTS]
const UNRESOLVED_ADDRESS = { address: 'local-hub', family: 4 }

const isLocal = (host) => LOCAL_HOST.test(host)
const isUntouched = (host) => isLocal(host) || FONT_HOSTS.includes(host)

const getServicePath = (host) => {
    const storage = OBJECT_STORAGE_HOST.exec(host)
    if (storage === null) return `/${host}`
    return storage[1] === undefined ? '/r2' : `/r2/${storage[1]}`
}

const redirect = (url) => {
    if (!/^https?:$/.test(url.protocol) || isUntouched(url.hostname)) return null
    if (SERVICES_URL === undefined) throw new Error(`local-hub 이 막은 외부 요청: ${url.href}`)
    return new URL(`${SERVICES_URL}${getServicePath(url.hostname)}${url.pathname}${url.search}`)
}

const originalFetch = globalThis.fetch
const guardedFetch = async (input, init) => {
    const target = redirect(new URL(input instanceof Request ? input.url : String(input)))
    if (target === null) return originalFetch(input, init)
    return originalFetch(input instanceof Request ? new Request(target, input) : target, init)
}
globalThis.fetch = Object.assign(guardedFetch, originalFetch)

const readArguments = (protocol, args) => {
    const [first, ...rest] = args
    const hasAddress = typeof first === 'string' || first instanceof URL
    const settings = hasAddress ? (typeof rest[0] === 'object' && rest[0] !== null ? rest[0] : {}) : first
    const callback = args.find((argument) => typeof argument === 'function')
    if (hasAddress) return { url: new URL(first), settings, callback }
    const host = settings.hostname ?? settings.host ?? 'localhost'
    const port = settings.port ? `:${settings.port}` : ''
    return { url: new URL(`${settings.protocol ?? protocol}//${host.replace(/:\d+$/, '')}${port}${settings.path ?? '/'}`), settings, callback }
}

const guardRequests = (module, protocol) => {
    const originalRequest = module.request
    const originalHttpRequest = http.request

    const request = (...args) => {
        if (args[0]?.socketPath) return originalRequest(...args)
        const { url, settings, callback } = readArguments(protocol, args)
        const target = redirect(url)
        if (target === null) {
            if (settings.lookup === undefined || !isLocal(url.hostname)) return originalRequest(...args)
            return originalRequest(url, { ...settings, lookup: undefined }, callback)
        }
        const { method, headers, signal, timeout } = settings
        return originalHttpRequest(target, { method, headers, signal, timeout }, callback)
    }

    module.request = request
    module.get = (...args) => {
        const sent = request(...args)
        sent.end()
        return sent
    }
}
guardRequests(https, 'https:')
guardRequests(http, 'http:')

const originalLookup = dns.lookup
dns.lookup = async (host, options) => {
    if (RESOLVED_HOSTS.includes(host)) return originalLookup(host, options)
    return options?.all ? [UNRESOLVED_ADDRESS] : UNRESOLVED_ADDRESS
}

syncBuiltinESMExports()
