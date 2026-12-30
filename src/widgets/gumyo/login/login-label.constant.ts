import type { LoginFeature } from '@features/auth/login-layout'
import type { ConsoleSection } from '@shared/gumyo/constants/site'

type SectionLabels = { title: string; description: string; home: string; featureTitle: string; features: readonly LoginFeature[] }

export const NO_PERMISSION_HINT = '이 계정에는 관리 권한이 없습니다.'

export const SECTION_LOGIN_LABELS = {
    admin: {
        title: '관리 화면 로그인',
        description: '관리 권한이 있는 계정으로 로그인하세요.',
        home: '관리 화면으로',
        featureTitle: '관리 화면에서 하는 일',
        features: [
            { title: '운영 현황', description: '서비스마다 쌓인 자료와 최근 상태를 봅니다.' },
            { title: '사용자와 세션', description: '역할과 한도를 정하고 로그인된 기기를 끊습니다.' },
            { title: '블로그와 기록', description: '글과 댓글을 관리하고 로그와 요청 기록을 찾습니다.' },
        ],
    },
    manage: {
        title: '내 화면 로그인',
        description: '내 자료를 관리하려면 로그인하세요.',
        home: '내 화면으로',
        featureTitle: '내 화면에서 하는 일',
        features: [
            { title: '메일 계정과 동기화', description: '연결한 메일 계정과 동기화 기록을 봅니다.' },
            { title: '일정과 파일', description: '내 일정과 그룹, 올린 파일과 폴더를 정리합니다.' },
            { title: '이력서와 키', description: '이력서를 고치고 연결과 키를 관리합니다.' },
        ],
    },
} as const satisfies Record<ConsoleSection, SectionLabels>
