'use client'

import { useRouter } from 'next/navigation'
import { type ActionResult, runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'

type TaxonomyMutationOptions<Input, Output> = Omit<
    Parameters<typeof useToastMutation<Input, Output>>[0],
    'mutationFn' | 'invalidate' | 'refetchType'
> & {
    action: (input: Input) => Promise<ActionResult<Output>>
}

/** Runs a Server Action of the categories or tags. A success renders the page again by itself, and a target that is gone reads the page again. */
export const useTaxonomyMutation = <Input, Output>({ action, ...options }: TaxonomyMutationOptions<Input, Output>) => {
    const router = useRouter()

    return useToastMutation<Input, Output>({
        ...options,
        mutationFn: async (input) => {
            try {
                return unwrapActionResult(await runServerAction(() => action(input)))
            } catch (error) {
                if (isMissing(error)) router.refresh()
                throw error
            }
        },
    })
}
