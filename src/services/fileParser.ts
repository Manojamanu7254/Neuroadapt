import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Set up the worker for PDF.js
// In a Vite environment, we can use the pre-built worker from the node_modules
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export const extractTextFromFile = async (file: File): Promise<string | { base64: string, mimeType: string }> => {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const mimeType = file.type;

  if (extension === 'pdf' || mimeType === 'application/pdf') {
    const base64 = await fileToBase64(file);
    return { base64, mimeType: 'application/pdf' };
  } else if (extension === 'docx') {
    return extractTextFromDocx(file);
  } else if (['mp3', 'wav', 'm4a', 'aac', 'ogg'].includes(extension || '') || mimeType.startsWith('audio/')) {
    const base64 = await fileToBase64(file);
    return { base64, mimeType: mimeType || `audio/${extension}` };
  } else if (['txt', 'md', 'csv'].includes(extension || '')) {
    return file.text();
  } else {
    throw new Error('Unsupported file format. Please upload a PDF, DOCX, Audio, or text file.');
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

const extractTextFromPDF = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item: any) => item.str);
    fullText += strings.join(' ') + '\n';
  }

  return fullText;
};

const extractTextFromDocx = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
};
