import { handleCollectionSchedule } from '../../../../utils/collection-schedule-api'

export default defineEventHandler((event) => handleCollectionSchedule(event, 'DELETE'))
