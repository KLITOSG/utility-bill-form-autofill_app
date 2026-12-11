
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
       <input class="rounded border p-2" name="fullName" type="text">
      </label>

      <label class="grid gap-1">
        Address
        <input class="rounded border p-2" name="address" type="text">
      </label>

      <label class="grid gap-1">
        Postal code
        <input class="rounded border p-2" name="postalCode" type="text">
      </label>

      <label class="grid gap-1">
        City / area
        <input class="rounded border p-2" name="city" type="text">
      </label>

      <label class="grid gap-1 sm:col-span-2">
        Supply number
        <input class="rounded border p-2" name="supplyNumber" type="text">
      </label>

      <button class="rounded bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 sm:col-span-2" type="submit">
       Continue
      </button>
    </form>
  </main>
`
const form = document.querySelector('#customer-form')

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
  const response = await fetch('/api/extract', {
    method:'POST',
    body: formData,
  })

  const result = await response.json()
  console.log('Server response:', result)
})
