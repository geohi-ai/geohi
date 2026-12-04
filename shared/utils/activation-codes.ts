export const activationCodeBatchLimit = 100
export const activationCodeUsageFilters = ['all', 'used', 'unused'] as const
export type ActivationCodeUsage = typeof activationCodeUsageFilters[number]

export function isActivationCodeBatchCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= activationCodeBatchLimit
}
