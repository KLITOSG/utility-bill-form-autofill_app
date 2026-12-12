
import './style.css';

document.querySelector('#app').innerHTML = `
  <main class="mx-auto max-w-3xl p-8"> 
    <h1 class="text-3xl font-bold">
      Electricity bill form
    </h1>

    <form id="customer-form" class="mt-8 grid gap-8 rounded-xl border p-6 sm:grid-cols-2">
      <section class="mt-8 rounded-xl border p-6">
        <h2> Upload a Bill </h2> 
        
        <input class="mt-4 block" type="file" name="bill" accept=".pdf,.jpg,.jpeg,.png" required>
      </section>

    
      <h2 class="text-xl font-semibold sm:col-span-2"> Customer detail</h2>
        
      <label class="grid gap-1">
       Full name
       <input class="rounded border p-2" name="fullName" type="text" required>
      </label>

      <label class="grid gap-1">
        Address
        <input class="rounded border p-2" name="address" type="text" required>
      </label>

      <label class="grid gap-1">
        Postal code
        <input class="rounded border p-2" name="postalCode" type="text" required>
      </label>

      <label class="grid gap-1">
        City / area
        <input class="rounded border p-2" name="city" type="text" required>
      </label>

      <label class="grid gap-1 sm:col-span-2">
        Supply number
        <input class="rounded border p-2" name="supplyNumber" type="text" required>
      </label>

      <button id="extract-button" class="rounded bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 sm:col-span-2 disabled:cursor-not-allowed disabled:opacity-50" type="submit" formnovalidate>
       Extract Details
      </button>

     <button id="submit-details" class="rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 sm:col-span-2" type="button" disabled>
       Submit reviewed details
     </button>

     <p id="submission-status" class="text-sm text-green-700 sm:col-span-2" role="status" aria-live="polite"></p>

    </form>

    <button id="download-results" class="mt-4 rounded bg-gray-700 px-4 py-2 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50" type="button" disabled>
     Download results JSON
    </button>

  </main>
`
const form = document.querySelector('#customer-form')
const submitButton = document.querySelector('#submit-details')
const submissionStatus = document.querySelector('#submission-status')
const extractButton = document.querySelector('#extract-button')
const downloadButton = document.querySelector('#download-results')
const extractionResults = []
const pricing = {
  model: 'gemini-3.8-flash',
  standardInputUsdPerMillion: 0.75,
  standardOutputUsdPerMillion: 3.75,
  pricingDate: '2026-12-12',
  pricesValidThrough: '2026-12-31',
  usdPerEur: 1.082,
  exchangeRateDate: '2026-12-11',
}

downloadButton.addEventListener('click', () => {
  const json = JSON.stringify(extractionResults, null, 2)
  const file = new Blob([json], { type: 'application/json' })
  const fileUrl = URL.createObjectURL(file)
  const link = document.createElement('a')

  link.href = fileUrl
  link.download = 'bill-extraction-results.json'
  link.click()

  URL.revokeObjectURL(fileUrl)
})

submitButton.addEventListener('click', () => {
  if (!form.reportValidity()) return

  submissionStatus.textContent = 'Reviewed details submitted for this demo.'
})

form.addEventListener('submit',async (event) => {
  event.preventDefault()

  const formData = new FormData(form)
  const billfile = formData.get('bill')
  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']
  const maxFileSize = 10*1024*1024

  if(!allowedTypes.includes(billfile.type)) {
    alert('Please select a PDF, JPG, or PNG file.')
    return
  }

  if(billfile.size > maxFileSize) {
    alert('The file must be 10 MB or smaller.')
    return
  }
  
  extractButton.disabled = true
submitButton.disabled = true
submissionStatus.textContent = 'Analyzing bill... Please wait.'

try {
  const response = await fetch('/api/extract', {
    method: 'POST',
    body: formData,
  })

  const result = await response.json()
  console.log('Server response:', result)

  if (!response.ok) {
    submissionStatus.textContent =
      result.error ?? 'Could not analyze the bill.'
    return
  }
 
 const inputCostUsd =
  (result.metrics.inputTokens * pricing.standardInputUsdPerMillion) / 1_000_000
 const outputCostUsd =
  (result.metrics.billableOutputTokens * pricing.standardOutputUsdPerMillion) / 1_000_000
 const paidCostUsd = inputCostUsd + outputCostUsd

 extractionResults.push({
  billNumber: extractionResults.length + 1,
  sourceFile: billfile.name,
  model: pricing.model,
  fields: result.fields,
  metrics: result.metrics,
  cost: {
    actualFreeTierCostEur: 0,
    standardPaidEstimate: {
      inputCostUsd: Number(inputCostUsd.toFixed(10)),
      outputCostUsd: Number(outputCostUsd.toFixed(10)),
      totalCostUsd: Number(paidCostUsd.toFixed(10)),
      totalCostEur: Number((paidCostUsd / pricing.usdPerEur).toFixed(10)),
      calculation:
        `(${result.metrics.inputTokens} × $${pricing.standardInputUsdPerMillion} + ${result.metrics.billableOutputTokens} × $${pricing.standardOutputUsdPerMillion}) ÷ 1,000,000 ÷ ${pricing.usdPerEur} USD/EUR`,
    },
    pricing: {
      tier: 'Standard paid tier equivalent; Gemini free-tier API usage is $0 while within quota.',
      inputUsdPerMillionTokens: pricing.standardInputUsdPerMillion,
      outputUsdPerMillionTokensIncludingThinking: pricing.standardOutputUsdPerMillion,
      billableOutputTokens: result.metrics.billableOutputTokens,
      pricingDate: pricing.pricingDate,
      pricesValidThrough: pricing.pricesValidThrough,
      exchangeRateUsdPerEur: pricing.usdPerEur,
      exchangeRateDate: pricing.exchangeRateDate,
    },
    sources: [
      'https://ai.google.dev/gemini-api/docs/pricing#gemini-3.8-flash',
      'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',
    ],
  },
})

downloadButton.disabled = false

const extracted = result.fields

form.elements.fullName.value = extracted.fullName ?? ''
form.elements.address.value = extracted.address ?? ''
form.elements.postalCode.value = extracted.postalCode ?? ''
form.elements.city.value = extracted.city ?? ''
form.elements.supplyNumber.value = extracted.supplyNumber ?? ''

submitButton.disabled = false
submissionStatus.textContent =
  'Extraction complete. Review and correct the details before submitting.'
} catch (error) {
  console.error('Extraction request failed:', error.message)
  submissionStatus.textContent =
    'Could not reach the server. Check that it is running and try again.'
} finally {
  extractButton.disabled = false
}

})
