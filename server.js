// Load environment variables from .env if present
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');

const upload = multer(); // memory storage
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
const GEMINI_ENDPOINT = process.env.GEMINI_ENDPOINT || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || '';

// The OCR prompt to send to Gemini (as requested by the user)
const OCR_PROMPT = `You are an OCR field extractor.\nExtract only the following fields from the provided image of a document.\nReturn your result as pure JSON without markdown formatting or explanation. Do not use triple backticks or language tags like json.\nCitizenship No., Full Name, Sex, Date of Birth, District\nOnly include values you can confidently detect. All values should be in English. You need to read the Address value properly and extract the district out of it.\nIf something is not found, just write N/A. Do not include any additional explanation or commentary.`;

app.post('/api/ocr', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded under "document" field' });
    }

    // Convert file buffer to base64
    const b64 = req.file.buffer.toString('base64');
    const mime = req.file.mimetype || 'image/jpeg';
    const dataUrl = `data:${mime};base64,${b64}`;

    // Build payload to forward. This is intentionally generic: the server forwards a JSON containing the prompt and the image.
    // IMPORTANT: Set GEMINI_ENDPOINT and GEMINI_API_KEY to match the actual Gemini API endpoint and key you have.
    if (!GEMINI_ENDPOINT || !GEMINI_API_KEY) {
      // If not configured, return a helpful message and a mock output example
      return res.status(400).json({
        error: 'GEMINI_ENDPOINT and/or GEMINI_API_KEY not set. Create a .env file with GEMINI_API_KEY, GEMINI_ENDPOINT and optionally GEMINI_MODEL. See README.md for details.',
        example_request_body: {
          prompt: OCR_PROMPT,
          image_base64: dataUrl,
          model: GEMINI_MODEL || 'your-gemini-model'
        }
      });
    }

    // allow model override from the form (client may pass a model field)
    const chosenModel = (req.body && req.body.model) ? req.body.model : (GEMINI_MODEL || undefined);

    const forwardBody = {
      prompt: OCR_PROMPT,
      image_base64: dataUrl,
      model: chosenModel
    };

    const headers = {
      'Authorization': `Bearer ${GEMINI_API_KEY}`,
      'Content-Type': 'application/json'
    };

    // Forward to Gemini (pass-through). The exact response format depends on your Gemini endpoint.
    const response = await axios.post(GEMINI_ENDPOINT, forwardBody, { headers, timeout: 60000 });

    // Return the Gemini response as-is to the client
    return res.status(response.status).json(response.data);
  } catch (err) {
    console.error('Error in /api/ocr:', err && err.toString());
    if (err.response) {
      // Forward Gemini error body if available
      return res.status(err.response.status || 500).json({ error: err.response.data || err.toString() });
    }
    return res.status(500).json({ error: err.toString() });
  }
});

app.listen(PORT, () => {
  console.log(`OCR proxy server listening on port ${PORT}`);
  console.log('Make sure GEMINI_ENDPOINT and GEMINI_API_KEY environment variables are set before using.');
});
