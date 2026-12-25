export const createFollowerStatistic = (followerCount: number) => ({
    '@type': 'InteractionCounter',
    'interactionType': 'https://schema.org/FollowAction',
    'userInteractionCount': followerCount,
})
