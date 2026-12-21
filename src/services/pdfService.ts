import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateInterviewPDF = (data: {
    userName: string;
    date: string;
    mode: string;
    scores: any;
    feedback: { question: string; userAnswer: string; betterAnswer: string; feedback: string }[];
    isCheated: boolean;
}) => {
    const doc = new jsPDF() as any;
    const { userName = 'Candidate', date, mode = 'Technical', scores = {}, feedback = [], isCheated } = data;

    // Header Title
    doc.setFontSize(22);
    doc.setTextColor(30, 27, 75); // Indigo 950
    doc.text('AI Executive Panel Assessment Report', 14, 22);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Candidate: ${userName}`, 14, 32);
    doc.text(`Evaluation Date: ${date}`, 14, 37);
    doc.text(`Interview Track: ${mode.toUpperCase()} PANEL`, 14, 42);

    if (isCheated) {
        doc.setTextColor(220, 38, 38); // red-600
        doc.text('SECURITY NOTICE: Integrity anomaly detected during session.', 14, 48);
        doc.setTextColor(100);
    }

    // Performance Scores Section
    doc.setFontSize(14);
    doc.setTextColor(30, 27, 75);
    doc.text('Executive Competency Scores', 14, 60);

    const scoreData = [
        ['Technical Mastery', `${scores.technical ?? 75}%`],
        ['Communication Clarity', `${scores.communication ?? 75}%`],
        ['Confidence & Pacing', `${scores.confidence ?? 80}%`],
        ['Resume Alignment', `${scores.resumeDepth ?? 75}%`]
    ];

    autoTable(doc, {
        startY: 65,
        head: [['Evaluation Dimension', 'Score']],
        body: scoreData,
        theme: 'grid',
        headStyles: { fillColor: [104, 57, 182] }, // Purple brand color
        styles: { fontSize: 10 }
    });

    // Transcript & Feedback Section
    doc.addPage();
    doc.setFontSize(16);
    doc.setTextColor(30, 27, 75);
    doc.text('Detailed Session Transcription & Recommendations', 14, 20);

    const tableBody = (feedback || []).map((item: any, index: number) => [
        `Question ${index + 1}: ${item.question || 'N/A'}\n\nYour Answer: ${item.userAnswer || 'No response recorded.'}\n\nAI Critique: ${item.feedback || 'N/A'}\n\nRecommended Model Answer: ${item.betterAnswer || 'N/A'}`,
    ]);

    autoTable(doc, {
        startY: 28,
        body: tableBody.length > 0 ? tableBody : [['No question records found for this session.']],
        theme: 'plain',
        styles: { fontSize: 9, cellPadding: 6 },
        columnStyles: { 0: { cellWidth: 180 } }
    });

    // Save PDF file safely
    const cleanDate = (date || 'Report').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `Interview_Analytics_${userName}_${cleanDate}.pdf`;
    doc.save(fileName);
};
