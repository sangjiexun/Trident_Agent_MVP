import { defineEventHandler } from 'h3'
import { getDatabase } from '../db'
import { getEvents } from '../utils/dbQueries'

export default defineEventHandler(() => getEvents(getDatabase()))
