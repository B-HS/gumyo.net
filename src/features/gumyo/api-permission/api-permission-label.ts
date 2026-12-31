const REACH_LABEL = new Map([
    ['own', '내 자료'],
    ['all', '관리 기능'],
])
const RESOURCE_LABEL = new Map([
    ['calendar', '일정'],
    ['drive', '파일'],
    ['mail', '메일'],
    ['ai', 'AI'],
    ['resume', '이력서'],
    ['trender', 'Trender'],
    ['comment', '댓글'],
    ['dashboard', '현황'],
    ['post', '글'],
    ['taxonomy', '분류'],
    ['image', '이미지'],
    ['site', '블로그 링크'],
    ['message', '메시지'],
    ['log', '로그'],
    ['metrics', '수집 기록'],
    ['rbms', 'R-BMS'],
    ['memo', '메모'],
])
const ACTION_LABEL = new Map([
    ['read', '읽기'],
    ['write', '쓰기'],
    ['send', '보내기'],
    ['delete', '삭제'],
    ['share', '공유'],
    ['index', '색인'],
    ['release', '앱 올리기'],
])
const SUMMARY_COUNT = 2

/** The hub may know names that are not here yet. They are shown as they are. */
const getLabel = (labels: ReadonlyMap<string, string>, name: string) => labels.get(name) ?? name

export const getReachLabel = (reach: string) => getLabel(REACH_LABEL, reach)
export const getResourceLabel = (resource: string) => getLabel(RESOURCE_LABEL, resource)
export const getActionLabel = (action: string) => getLabel(ACTION_LABEL, action)

export const parseApiPermission = (name: string) => {
    const [reach = '', resource = '', action = ''] = name.split(':')
    return { reach, resource, action }
}

/** Words such as `일정 읽기`, or `[관리] 글 쓰기` for what belongs to everybody. */
export const describeApiPermission = (name: string) => {
    const { reach, resource, action } = parseApiPermission(name)
    return `${reach === 'all' ? '[관리] ' : ''}${getResourceLabel(resource)} ${getActionLabel(action)}`
}

/** The first permissions and how many more there are, for one table cell. */
export const summarizeApiPermissions = (names: readonly string[]) => {
    const shown = names.slice(0, SUMMARY_COUNT).map(describeApiPermission).join(', ')
    const restCount = names.length - SUMMARY_COUNT
    return restCount > 0 ? `${shown} 외 ${restCount}개` : shown
}
