import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Set up pdf.js worker using Vite's worker management
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
).toString();

export interface ParsedResume {
    text: string;
    source: 'pdf' | 'docx' | 'text';
}

export const parseResume = async (file: File): Promise<ParsedResume> => {
    console.log('Attempting to parse file:', file.name, 'size:', file.size);
    const extension = file.name.split('.').pop()?.toLowerCase();

    try {
        if (extension === 'pdf') {
            return await parsePDF(file);
        } else if (extension === 'docx' || extension === 'doc') {
            return await parseDOCX(file);
        } else {
            throw new Error('Unsupported file format. Please upload PDF or DOCX.');
        }
    } catch (error: any) {
        console.error('Extraction Error:', error);
        throw new Error(`Failed to extract text: ${error.message || 'Unknown error'}`);
    }
};

const parsePDF = async (file: File): Promise<ParsedResume> => {
    console.log('Parsing PDF...');
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });

    try {
        const pdf = await loadingTask.promise;
        console.log('PDF loaded, pages:', pdf.numPages);

        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items
                .map((item: any) => (item as any).str)
                .join(' ');
            fullText += pageText + '\n';
        }

        if (!fullText.trim()) {
            throw new Error('PDF appears to be empty or an image-based scan.');
        }

        return { text: fullText, source: 'pdf' };
    } catch (err: any) {
        console.error('PDF.js Error:', err);
        throw err;
    }
};

const parseDOCX = async (file: File): Promise<ParsedResume> => {
    console.log('Parsing DOCX...');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });

    if (!result.value.trim()) {
        throw new Error('DOCX file appears to be empty.');
    }

    return { text: result.value, source: 'docx' };
};
