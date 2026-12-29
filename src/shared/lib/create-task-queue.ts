/** Runs at most `limit` tasks at the same time. The others wait for their turn in the order they came. */
export const createTaskQueue = (limit: number) => {
    const queue: { runningCount: number; waiting: (() => void)[] } = { runningCount: 0, waiting: [] }

    return async <Result>(task: () => Promise<Result>) => {
        if (queue.runningCount >= limit) await new Promise<void>((resolve) => queue.waiting.push(resolve))
        else queue.runningCount += 1
        try {
            return await task()
        } finally {
            const next = queue.waiting.shift()
            if (next === undefined) queue.runningCount -= 1
            else next()
        }
    }
}
