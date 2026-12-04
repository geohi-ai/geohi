export function useTranslatedMessages(key: string) {
  const { tm, rt } = useI18n()
  const resolve = (value: any): any => {
    if (typeof value === 'string' || typeof value === 'function' || (value && typeof value === 'object' && 'type' in value)) return rt(value)
    if (Array.isArray(value)) return value.map(resolve)
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, resolve(item)]))
    return value
  }
  return computed(() => resolve(tm(key)))
}
