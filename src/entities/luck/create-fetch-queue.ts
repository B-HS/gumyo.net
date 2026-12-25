import 'server-only'

export const createFetchQueue = (limit: number) => {
    const waiting: (() => void)[] = []
    let activeCount = 0

    const acquire = async () => {
        if (activeCount < limit) {
            activeCount += 1
            return
        }
        await new Promise<void>((resolve) => waiting.push(resolve))
    }

    const release = () => {
        const startNext = waiting.shift()
        if (startNext) {
            startNext()
            return
        }
        activeCount -= 1
    }

    return {
        hasRoom: () => activeCount < limit,
        run: async <T>(task: () => Promise<T>) => {
            await acquire()
            try {
                return await task()
            } finally {
                release()
            }
        },
    }
}
