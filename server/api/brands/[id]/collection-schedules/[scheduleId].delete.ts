import { proxyCollectionSchedule } from '../../../../utils/collection-schedule-proxy'

export default defineEventHandler((event) => proxyCollectionSchedule(event, 'DELETE'))
