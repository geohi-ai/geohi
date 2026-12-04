import { createError } from 'h3'

export function geoDataProxyError(error: any, fallback: string) {
  const responseData = error?.data && typeof error.data === 'object' ? error.data : {}
  const message = responseData.error || responseData.message || responseData.statusMessage || error?.statusMessage || error?.message || fallback
  const details = {
    code: typeof responseData.code === 'string' ? responseData.code : undefined,
    stage: typeof responseData.stage === 'string' ? responseData.stage : undefined,
    requestId: typeof responseData.requestId === 'string' ? responseData.requestId : undefined
  }
  return createError({
    statusCode: error?.response?.status || error?.statusCode || 502,
    statusMessage: String(message),
    data: Object.values(details).some(Boolean) ? details : undefined
  })
}
