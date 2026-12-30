import { createServer } from 'node:http'
import sirv from 'sirv'
import handler from './api/handler.js'

const serve = sirv('public', { dev: true })
createServer((req, res) => {
  if (req.url.split('?')[0] === '/api/handler') return handler(req, res)
  serve(req, res)
}).listen(Number(process.env.PORT || 3000))
