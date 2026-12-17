import serverless from 'serverless-http'
import { app, initializeDatabase } from '../../api/server.mjs'

const expressHandler = serverless(app)

export async function handler(event, context) {
  try {
    await initializeDatabase()
    return await expressHandler(event, context)
  } catch (error) {
    console.error('Netlify API initialization failed:', error)
    return { statusCode: 503, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ error: 'El servicio todavía no está disponible.' }) }
  }
}
