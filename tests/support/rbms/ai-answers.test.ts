import { expect, test } from 'bun:test'
import { aiGaugeAdviceSchema } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import { aiGoalPlanSchema, aiGoalSchema } from '@entities/rbms/ai-goal/ai-goal.schema'
import { aiJudgeHabitSchema } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import { aiCoachSchema, aiCompareSchema } from '@entities/rbms/ai-play/ai-play.schema'
import { aiProfileSchema } from '@entities/rbms/ai-profile/ai-profile.schema'
import { aiPracticeFolderViewSchema, aiRecommendViewSchema } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { aiRecordQueryAnswerSchema } from '@entities/rbms/ai-record-query/ai-record-query.schema'
import { aiReportSchema } from '@entities/rbms/ai-report/ai-report.schema'
import { trainingChartDetailSchema, trainingChartListSchema, trainingRemovalSchema } from '@entities/rbms/ai-training/ai-training.schema'
import { aiWeeklySchema } from '@entities/rbms/ai-weekly/ai-weekly.schema'
import * as answers from '@tests/support/rbms/ai-answers'

const { createAnswer } = answers

test.each([
    ['약점 프로필', aiProfileSchema, answers.createProfile()],
    ['추천', aiRecommendViewSchema, answers.createRecommend({ ai: createAnswer(answers.RECOMMEND_OUTPUT) })],
    ['연습 폴더', aiPracticeFolderViewSchema, answers.createPracticeFolder({ ai: createAnswer(answers.PRACTICE_OUTPUT) })],
    ['목표', aiGoalSchema.array(), answers.GOALS],
    ['목표 계획', aiGoalPlanSchema, answers.createGoalPlan()],
    ['주간 요약', aiWeeklySchema, answers.createWeekly({ ai: createAnswer(answers.WEEKLY_OUTPUT) })],
    ['리포트', aiReportSchema, answers.createReport({ ai: createAnswer(answers.REPORT_OUTPUT) })],
    ['판정 습관', aiJudgeHabitSchema, answers.createJudgeHabit({ ai: createAnswer(answers.JUDGE_HABIT_OUTPUT) })],
    ['게이지 조언', aiGaugeAdviceSchema, answers.createGaugeAdvice({ ai: createAnswer(answers.GAUGE_ADVICE_OUTPUT) })],
    ['판 코치', aiCoachSchema, answers.createCoach({ ai: createAnswer(answers.COACH_OUTPUT) })],
    ['비교', aiCompareSchema, answers.createCompare({ totals: answers.COMPARE_TOTALS })],
    ['훈련곡 목록', trainingChartListSchema, answers.createTrainingList()],
    ['훈련곡', trainingChartDetailSchema, answers.createTrainingDetail()],
    ['훈련곡 삭제', trainingRemovalSchema, answers.TRAINING_REMOVAL],
    ['기록에 묻기', aiRecordQueryAnswerSchema, answers.createRecordAnswer()],
])('%s 의 시험 자료는 스키마를 그대로 통과한다', (_name, schema, answer) => {
    expect(schema.parse(answer) as unknown).toEqual(answer)
})
