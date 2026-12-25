import { parsePositiveInt } from '@shared/lib/parse-positive-int'

const POST_ID_MAX = 2_147_483_647

/** Reads the post number of an address. The hub rejects a number beyond its id range with an error instead of 404, so such a number gives `null`. */
export const parsePostId = (value: string) => {
    const postId = parsePositiveInt(value)
    return postId !== null && postId <= POST_ID_MAX ? postId : null
}
