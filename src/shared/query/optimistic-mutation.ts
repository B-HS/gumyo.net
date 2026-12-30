import { hashKey, mutationOptions, type QueryClient, type QueryKey } from '@tanstack/react-query'

type OptimisticMutation<Data, Input> = {
    queryClient: QueryClient
    queryKey: QueryKey
    mutationFn: (input: Input) => Promise<unknown>
    update: (previous: Data, input: Input) => Data
    onError?: (error: Error) => void
}

const unsettledCounts = new WeakMap<QueryClient, Map<string, number>>()

const changeUnsettledCount = (queryClient: QueryClient, queryKey: QueryKey, change: 1 | -1) => {
    const counts = unsettledCounts.get(queryClient) ?? new Map<string, number>()
    const keyHash = hashKey(queryKey)
    const count = (counts.get(keyHash) ?? 0) + change
    unsettledCounts.set(queryClient, counts.set(keyHash, count))
    return count
}

/**
 * Keeps the current data of the queries under the given keys and returns a function that puts it back. Running queries go on.
 * A query that was removed in the meantime stays as it is, so a late failure does not bring back the data of a visitor who has signed out.
 * @param queryKeys - full keys or key prefixes
 */
export const captureQueries = (queryClient: QueryClient, queryKeys: readonly QueryKey[]) => {
    const queryCache = queryClient.getQueryCache()
    const snapshots = queryKeys.flatMap((queryKey) => queryCache.findAll({ queryKey }).map((query) => ({ query, data: query.state.data })))

    return () =>
        snapshots
            .filter(({ query }) => queryCache.get(query.queryHash) === query)
            .forEach(({ query, data }) => queryClient.setQueryData(query.queryKey, data))
}

/**
 * Cancels the running queries under the given keys and captures their data as `captureQueries` does.
 * Refetch the same keys when the mutation settles, because a cancelled first load is not started again.
 * @param queryKeys - full keys or key prefixes
 */
export const snapshotQueries = async (queryClient: QueryClient, queryKeys: readonly QueryKey[]) => {
    await Promise.all(queryKeys.map((queryKey) => queryClient.cancelQueries({ queryKey })))
    return captureQueries(queryClient, queryKeys)
}

/**
 * Builds mutation options that change one cached query before the request, restore it on failure and refetch it either way.
 * While offline the request fails at once, so the early change does not stay on the page unsaved.
 * When changes to the same key overlap, only the last one to settle refetches, so a refetch does not hide a change that is still being saved.
 * If you replace `onMutate` or `onSettled`, call the returned one from yours, because they count the overlapping changes.
 * @param options - `update` is skipped while the query has no data
 */
export const optimisticMutationOptions = <Data, Input>({ queryClient, queryKey, mutationFn, update, onError }: OptimisticMutation<Data, Input>) =>
    mutationOptions({
        mutationFn,
        networkMode: 'always',
        onMutate: async (input: Input) => {
            changeUnsettledCount(queryClient, queryKey, 1)
            const restore = await snapshotQueries(queryClient, [queryKey])
            queryClient.setQueryData<Data>(queryKey, (previous) => (previous === undefined ? undefined : update(previous, input)))
            return { restore }
        },
        onError: (error, _input, context) => {
            context?.restore()
            onError?.(error)
        },
        onSettled: async () => {
            if (changeUnsettledCount(queryClient, queryKey, -1) > 0) return
            await queryClient.invalidateQueries({ queryKey })
        },
    })
