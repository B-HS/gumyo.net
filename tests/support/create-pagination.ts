/** The page info that the hub adds to a list. */
export const createPagination = ({ page, limit, total }: { page: number; limit: number; total: number }) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
})
