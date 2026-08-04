import { defineEventHandler } from 'h3'
import { getDatabase } from '../../db'
import { getLatestSignals } from '../../utils/dbQueries'

export default defineEventHandler(() => getLatestSignals(getDatabase()))
