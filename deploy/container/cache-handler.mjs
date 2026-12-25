import fileSystemCache from 'next/dist/server/lib/incremental-cache/file-system-cache.js'

const FileSystemCache = fileSystemCache.default ?? fileSystemCache

export default class MemoryCache extends FileSystemCache {
    constructor(context) {
        super({ ...context, flushToDisk: false })
    }
}
