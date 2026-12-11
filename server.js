import express  from 'express'
import dotenv from 'dotenv'
import OpenAI from 'openai'
import multer from 'multer'

dotenv.config()
const openai = new OpenAI()

const app = express()
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {fileSize: 10*1024*1024},
})
const port = 3000

app.get('/api/health', (request,response) => {
    response.json({status: 'ok'})
})

app.post('/api/extract', upload.single('bill'), (request, response) => {
  if (!request.file) {
    return response.status(400).json({ error: 'Bill file is required.' })
  }

  response.json({
    received: true,
    mimeType: request.file.mimetype,
    size: request.file.size,
  })
})

app.listen(port, ()=> {
    console.log(`Server listeng on http://localhost:${port}`)
})