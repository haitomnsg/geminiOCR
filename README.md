# Nepal Citizenship OCR → Gemini (proxy)

This small app accepts an uploaded image of a Nepal citizenship document, attaches the OCR prompt you provided, and forwards it to a Gemini endpoint you configure via environment variables. The app returns whatever the model returns (expected: JSON with the extracted fields).

Important: this project does not embed or hardcode any API keys in the frontend. Set the GEMINI_API_KEY and GEMINI_ENDPOINT environment variables on the server before starting.

## Files added

- `server.js` — Express server with `/api/ocr` POST endpoint (accepts multipart `document` file)
- `public/index.html` — Frontend upload UI
- `public/script.js` — Client-side upload logic and result display
- `package.json` — dependencies and start script

## OCR prompt

The backend will send this prompt to the Gemini endpoint exactly as below:

```
You are an OCR field extractor.
Extract only the following fields from the provided image of a document.
Return your result as pure JSON without markdown formatting or explanation. Do not use triple backticks or language tags like json.
Citizenship No., Full Name, Sex, Date of Birth, District
Only include values you can confidently detect. All values should be in English. You need to read the Address value properly and extract the district out of it.
If something is not found, just write N/A. Do not include any additional explanation or commentary.
```

## How it forwards to Gemini

The server sends a JSON payload to `GEMINI_ENDPOINT` with the following shape:

```
{
  "prompt": "(see prompt above)",
  "image_base64": "data:<mime>;base64,<...>",
  "model": "optional model name from GEMINI_MODEL env or client"
}
```

The exact details (header names, query params, or body format) required by your Gemini hosting may differ. If your Gemini API expects a different schema, update `server.js` to build the correct request body and headers.

## Setup (Windows PowerShell)

1. Install dependencies:

```powershell
cd "C:\Users\Haitomns\Downloads\ocr"
npm install
```

2. Configure environment variables. You can either set them in your shell (PowerShell example below) or create a `.env` file in the project root (recommended for local testing).

Option A — create a `.env` file (recommended):

1. Copy the example file:

```powershell
cp .env.example .env
```

2. Edit `.env` and fill in your values (example):

```
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
GEMINI_ENDPOINT=https://your.gemini.endpoint/forward
GEMINI_MODEL=gemini-2.5-flash
```

The server uses `dotenv` to load `.env` when it starts.

Option B — set environment variables in PowerShell for the current session:

```powershell
$env:GEMINI_API_KEY = "YOUR_GEMINI_API_KEY"
$env:GEMINI_ENDPOINT = "https://your.gemini.endpoint/whatever"
# optional:
$env:GEMINI_MODEL = "gemini-1.0"

# Start server
node server.js
```

Note: If you want to set them permanently, use `setx` (PowerShell) or configure your system environment variables.

## Usage

- Open http://localhost:3000 in your browser
- Choose the citizenship image, optionally fill model name, and click "Upload & Extract"
- Result area will display whatever the endpoint returns. If your Gemini model returns text containing JSON, the frontend will attempt to pretty-print it.

## If you don't have a Gemini endpoint yet

You can point `GEMINI_ENDPOINT` to a custom proxy that implements whatever format your cloud provider expects. The server is intentionally a thin forwarder to keep the request shape clear.

## Security

- Do not put your API key into `public/script.js` or any shipped frontend file. Keep keys in server environment variables.
- For production, add proper auth, rate-limiting, and HTTPS.

## Next steps / customization suggestions

- If your Gemini endpoint accepts images differently (multipart or a specific JSON field), adapt `server.js` to match the required schema and headers.
- Add logging, retries, and result validation/parsing if you want a stricter JSON-only output.
- Optionally, implement a small result postprocessor that extracts the 5 requested fields from the model response if the model returns text.
