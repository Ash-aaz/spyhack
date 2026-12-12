import type { Reliability } from '../engine/types'

export const informationGrades = {
  1: 'confirmed by other sources',
  2: 'probably true',
  3: 'possibly true',
  4: 'doubtful',
  5: 'improbable',
  6: 'cannot be judged',
} as const

export type RecordGrade = {
  reliability: Exclude<Reliability, 'unknown'>
  information: keyof typeof informationGrades
}

export function validGrade(grade: RecordGrade) {
  return typeof grade.reliability === 'string' && /^[A-F]$/.test(grade.reliability)
    && Number.isInteger(grade.information) && Object.hasOwn(informationGrades, grade.information)
}
