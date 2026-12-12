import express from 'express'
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

const billFieldsSchema = {
  type: 'object',
  properties: {
    fullName: {
      type: 'string',
      description: 'Name of the electricity account holder. Use an empty string if unreadable.',
    },
    address: {
      type: 'string',
      description: 'Street and street number. Use an empty string if unreadable.',
    },
    postalCode: {
      type: 'string',
      description: 'Postal code. Use an empty string if unreadable.',
    },
    city: {
      type: 'string',
      description: 'City or area. Use an empty string if unreadable.',
    },
    supplyNumber: {
      type: 'string',
      description: 'Number labeled Αριθμός Παροχής, not the meter number or payment code. Use an empty string if unreadable.',
    },
  },
  required: ['fullName', 'address', 'postalCode', 'city', 'supplyNumber'],
  additionalProperties: false,
}


app.get('/api/health', (_request,response) => {
    response.json({status: 'ok'})
})

app.post('/api/extract', upload.single('bill'), async (request, response) => {
  if (!request.file) {
    return response.status(400).json({ error: 'Bill file is required.' })
  }
  
  const buffer = request.file.buffer
  const isPdf = buffer.subarray(0, 1024).includes(Buffer.from('%PDF-'))
  const isJpeg = 
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  const isPng = buffer
   .subarray(0,8)
   .equals(Buffer.from([0x89,0x50,0x4e,0x47, 0x0d, 0x0a, 0x1a, 0x0a]))  

  if(!isPdf && !isJpeg && !isPng) {
    return response.status(400).json ({error: 'Unsupported file contents '})
  }
  
const detectedMimeType = isPdf
  ? 'application/pdf'
  : isJpeg
    ? 'image/jpeg'
    : 'image/png'
  
const base64File = buffer.toString('base64')
const dataUrl = `data:${detectedMimeType};base64,${base64File}`

const modelFileInput =
  detectedMimeType === 'application/pdf'
    ? {
        type: 'input_file',
        filename: 'electricity-bill.pdf',
        file_data: dataUrl,
        detail: 'high',
      }
    : {
        type: 'input_image',
        image_url: dataUrl,
        detail: 'high',
      }

  const startedAt = Date.now()

  try {
    const aiResponse = await openai.responses.create({
      model: 'gpt-5.4-mini',
      input: [
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: 'Read this Greek electricity bill. Extract the account holder’s full name, street and number, postal code, city or area, and the electricity supply number labeled Αριθμός Παροχής. Do not confuse it with the meter number, account number, or payment reference. Return an empty string for any field you cannot read. Never guess. Preserve the text as printed.',
            },
            modelFileInput,
          ],
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'electricity_bill_fields',
          strict: true,
          schema: billFieldsSchema,
        },
      },
    })

    const responseTimeMs = Date.now() - startedAt


    if (!aiResponse.output_text) {
     return response.status(502).json({error: 'The model returned no readable fields'})  
    }

    return response.json({
      fields: JSON.parse(aiResponse.output_text),
      metrics: {
        responseTimeMs,
        inputTokens: aiResponse.usage.input_tokens,
        outputTokens: aiResponse.usage.output_tokens,
      },
    })
  } 
  catch (error) {
    console.error('Bill extraction failed', error.message)
    return response.status(502).json({error: 'The bill could not be analyzed. Please try again.'})
  }
})

app.listen(port, ()=> {
    console.log(`Server listeng on http://localhost:${port}`)
})