import type { CaldavProfileDialogLabels } from '@features/caldav-profile-dialog/caldav-profile-dialog'

export const CALDAV_PROFILE_LABEL = {
    title: 'iPhone, Mac 등록 정보',
    name: '이름',
    defaultName: '내 달력',
    description: '설명',
    descriptionPlaceholder: '선택',
    accountDescription: '{name} CalDAV 계정 설정',
    server: '서버 주소',
    copyServer: '주소 복사',
    serverCopied: '서버 주소 복사됨',
    token: '비밀번호(토큰)',
    showToken: '토큰 보기',
    hideToken: '토큰 숨기기',
    copyToken: '토큰 복사',
    tokenCopied: '토큰 복사됨',
    copyFailed: '복사 실패',
    cancel: '취소',
    save: '내려받기',
} as const satisfies CaldavProfileDialogLabels
