const form = document.getElementById('uploadForm');
const resultEl = document.getElementById('result');
const statusEl = document.getElementById('status');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  resultEl.textContent = '';
  statusEl.textContent = 'Uploading...';

  const input = document.getElementById('documentInput');
  if (!input.files || input.files.length === 0) {
    statusEl.textContent = 'Please choose a file.';
    return;
  }

  const file = input.files[0];
  const modelVal = document.getElementById('modelInput').value.trim();

  const fd = new FormData();
  fd.append('document', file);
  if (modelVal) fd.append('model', modelVal);

  try {
    const resp = await fetch('/api/ocr', { method: 'POST', body: fd });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ message: 'Unknown error' }));
      statusEl.textContent = `Error: ${resp.status} ${resp.statusText}`;
      resultEl.textContent = JSON.stringify(err, null, 2);
      return;
    }

    const data = await resp.json();
    statusEl.textContent = 'Done.';

    // If the Gemini model returns plain text containing JSON, try to pretty-print it
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        resultEl.textContent = JSON.stringify(parsed, null, 2);
      } catch (e) {
        resultEl.textContent = data;
      }
    } else {
      resultEl.textContent = JSON.stringify(data, null, 2);
    }
  } catch (err) {
    statusEl.textContent = 'Network or server error';
    resultEl.textContent = (err && err.toString()) || 'Error';
  }
});
