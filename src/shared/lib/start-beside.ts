type RunJob<Job, Answer> = (job: Job, signal: AbortSignal, answer: (message: Answer) => void) => Promise<void>

type BesideOptions<Job, Answer> = {
    createWorker: () => Worker
    /** For browsers that cannot start the worker. The page may stand still for a moment. */
    loadHere: () => Promise<RunJob<Job, Answer>>
    /** Whether nothing comes after this answer. */
    isLast: (message: Answer) => boolean
    /** What to say when the worker breaks in the middle. */
    broken: Answer
}

/** Lets a worker do the job that it gets. Call it once in the file of the worker. Whoever wants it to stop ends the worker. */
export const serveBeside = <Job, Answer>(run: RunJob<Job, Answer>) =>
    globalThis.addEventListener(
        'message',
        ({ data }: MessageEvent<Job>) => void run(data, new AbortController().signal, (message) => globalThis.postMessage(message)),
    )

/** Runs a long job in a worker, so that it does not hold up what the user does. Returns what starts it, which returns what stops it. Nothing is answered after that. */
export const createBesideStarter =
    <Job, Answer>({ createWorker, loadHere, isLast, broken }: BesideOptions<Job, Answer>) =>
    (job: Job, onAnswer: (message: Answer) => void) => {
        const startHere = () => {
            const controller = new AbortController()
            const answer = (message: Answer) => {
                if (!controller.signal.aborted) onAnswer(message)
            }
            const run = async () => (await loadHere())(job, controller.signal, answer)
            void run()
            return () => controller.abort()
        }

        const openWorker = () => {
            try {
                return createWorker()
            } catch {
                return null
            }
        }

        const worker = openWorker()
        if (worker === null) return startHere()

        const state = { hasAnswered: false, stop: () => worker.terminate() }
        worker.onmessage = ({ data }: MessageEvent<Answer>) => {
            state.hasAnswered = true
            if (isLast(data)) worker.terminate()
            onAnswer(data)
        }
        worker.onerror = (event) => {
            event.preventDefault()
            worker.terminate()
            if (state.hasAnswered) onAnswer(broken)
            else state.stop = startHere()
        }
        worker.postMessage(job)
        return () => state.stop()
    }
