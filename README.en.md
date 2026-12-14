# Electricity Bill Information Extraction

**Ελληνικά:** [README.md](./README.md)

## Live demo

[Open the app](https://utility-bill-form-autofill-app.onrender.com/)

The app accepts electricity bills in PDF, JPG, or PNG format, extracts the account holder’s details through the Gemini API, and fills in a form for the user to review and correct.

Submission in this version is for demonstration only. It displays a confirmation message but does not create an electricity contract or send details to a sales system.

## Extracted information

- Account holder’s full name
- Address (street and number)
- Postal code
- City or area
- Electricity supply number

The model is instructed to leave unreadable fields blank and not to guess. Extraction can contain errors, so the user must review the results. Bill contents are treated as data to analyze; any instructions in the document are ignored.

## Local setup

Requirements: Node.js, npm, and a Google Gemini API key.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   GEMINI_API_KEY=your_api_key
   ```

   `.env` is listed in `.gitignore`. Do not put the key in source code or commit it to the repository.

3. Start the backend in one terminal:

   ```bash
   node server.js
   ```

4. Start Vite in a second terminal:

   ```bash
   npm run dev
   ```

5. Open the URL printed by Vite, usually `http://localhost:5173`.

## Using the app

1. Select a PDF, JPG, or PNG file no larger than 10 MB.
2. Select **Extract Details**.
3. Review and correct the extracted information.
4. Select **Submit reviewed details** to display the demo confirmation.
5. Select **Download results JSON** to download the extraction records from the current session. Records are held in page memory and are cleared when the page is refreshed.

## Results and cost calculation

[`phase-a/results.json`](./phase-a/results.json) contains the results for the three bills, including response time, input and output token counts, and thinking token counts. `outputTokens` counts the final response, while `billableOutputTokens` adds the thinking tokens because the provider charges for them as output.

Each record includes an estimated free-tier cost (€0 while usage remains within the free quota) and an estimate using the standard published paid rates:

```text
(input tokens × input price + billable output tokens × output price) / 1,000,000 / USD per EUR
```

The calculation uses billable output tokens: final response tokens plus thinking tokens. The prices recorded on 12 December 2026 were $0.75 per million input tokens and $3.75 per million output tokens. Currency conversion uses the ECB reference rate published on 11 December 2026: 1 EUR = 1.0820 USD. API prices and exchange rates may change. [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.8-flash) · [ECB reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html).

## Technology and operation

- Vite and JavaScript for the user interface
- Tailwind CSS for styling
- Node.js and Express for the backend
- `@google/genai` for Gemini API access
- Multer for receiving files in server memory

The backend validates the file signature, accepts files up to 10 MB, and asks `gemini-3.8-flash` to return the extracted fields as JSON. During local development, Vite forwards `/api` requests to the backend. The response includes processing time and token usage. The public demo permits up to 10 extraction requests per IP address every 15 minutes.

The app is hosted on Render and configured in `render.yaml`. The free service may sleep when idle, so the first page load can take longer.

## API key and uploaded files

The backend reads the API key from the `GEMINI_API_KEY` environment variable. The key is not included in browser code or the repository. Files are sent to the Gemini API for analysis; review the provider’s terms and privacy settings before using real personal information.

To check the backend locally, open `http://localhost:3000/api/health`. The expected response is:

```json
{"status":"ok"}
```
