import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;

export async function extractTextFromPdf(file: { arrayBuffer: () => any; }) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const doc = await loadingTask.promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map(item => ('str' in item ? item.str : '')).join(' ');
    text += '\n' + pageText;
  }
  return text;
}

export function parseFields(text: string) {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4,6})/);

  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  const firstLine = lines[0] || '';
  const nameFallback = firstLine.match(/[A-Z][a-z]+(?: [A-Z][a-z]+){0,3}/);
  const nameMatch = text.match(/(?:Name|Candidate|Applicant)?[:\s]*([A-Z][a-z]+(?: [A-Z][a-z]+){1,3})/);

  let phone = '';
  if (phoneMatch) {
    phone = phoneMatch[0].replace(/[\s.-]/g, '');
    // Count digits only
    const digitCount = phone.replace(/\D/g, '').length;
    if (digitCount > 10 && !phone.startsWith('+')) {
      phone = '+' + phone;
    }
  }

  return {
    name: nameMatch ? nameMatch[1] : (nameFallback ? nameFallback[0] : ''),
    email: emailMatch ? emailMatch[0] : '',
    phone,
  };
}