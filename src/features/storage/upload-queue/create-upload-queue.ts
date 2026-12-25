type UploadQueueOptions<Task> = { limit: number; run: (task: Task) => Promise<void> }

/** Runs tasks in the order they were added, at most `limit` at a time. A task that fails does not stop the next one. */
export const createUploadQueue = <Task>({ limit, run }: UploadQueueOptions<Task>) => {
    let waitingTasks: readonly Task[] = []
    let activeCount = 0

    const start = async (task: Task) => {
        activeCount += 1
        try {
            await run(task)
        } catch (error) {
            console.error('[storage] 올리기 작업이 오류로 끝났다', error)
        } finally {
            activeCount -= 1
            startWaiting()
        }
    }

    const startWaiting = () => {
        const startedTasks = waitingTasks.slice(0, limit - activeCount)
        waitingTasks = waitingTasks.slice(startedTasks.length)
        startedTasks.forEach((task) => void start(task))
    }

    return {
        add: (tasks: readonly Task[]) => {
            waitingTasks = [...waitingTasks, ...tasks]
            startWaiting()
        },
    }
}
