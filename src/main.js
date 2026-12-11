import './style.css';

document.querySelector('#app').innerHTML = `
  <main class="mx-auto max-w-3xl p-8"> 
    <h1 class="text-3xl font-bold">
      Electricity bill form
    </h1>

    <section class="mt-8 rounded-xl border p-6">
      <h2> Upload a Bill </h2> 
      
      <input class="mt-4 block" type="file" accept=".pdf,.jpg,.jpeg,.png">
    </section>
  </main>
`
