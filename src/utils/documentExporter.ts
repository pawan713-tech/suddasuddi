import { Document, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, Packer } from 'docx';
import { saveAs } from 'file-saver';
import type { AnalysisResult } from '../types';

/**
 * Export the corrected text and analysis report to a formatted Word (.docx) document
 */
export async function exportToDocx(result: AnalysisResult, includeReport: boolean = true): Promise<void> {
  const dateStr = new Date(result.timestamp).toLocaleDateString('ne-NP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const children: any[] = [];

  // Document Title
  children.push(
    new Paragraph({
      text: 'नेपाली शुद्धाशुद्धि प्रतिवेदन एवं शुद्ध सामग्री',
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 }
    })
  );

  // Metadata Subtitle
  children.push(
    new Paragraph({
      children: [
        new TextRun({ text: `मिति: ${dateStr}  |  `, color: '64748b', size: 20 }),
        new TextRun({ text: `कुल अशुद्धि: ${result.totalErrors}  |  `, color: '64748b', size: 20 }),
        new TextRun({ text: `शुद्धता स्तर: ${result.accuracyScore}%`, color: '16a34a', bold: true, size: 20 })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 }
    })
  );

  // Section 1: Corrected Content
  children.push(
    new Paragraph({
      text: '१. शुद्ध गरिएको सामग्री (Corrected Text):',
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 150 }
    })
  );

  // Paragraphs of corrected text
  const paragraphs = (result.correctedText || result.originalText).split('\n');
  for (const para of paragraphs) {
    if (para.trim()) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: para, size: 24, font: 'Mukta' })],
          spacing: { after: 160 }
        })
      );
    }
  }

  // Section 2: Error Correction Table (if included)
  if (includeReport && result.corrections.length > 0) {
    children.push(
      new Paragraph({
        text: '२. पहिचान भएका शुद्धाशुद्धि विवरण (Corrections Table):',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      })
    );

    const tableRows = [
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: 10, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: 'क्र.सं.', bold: true, size: 20 })] })]
          }),
          new TableCell({
            width: { size: 22, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: 'मूलमा भएको (अशुद्ध)', bold: true, size: 20, color: 'dc2626' })] })]
          }),
          new TableCell({
            width: { size: 22, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: 'शुद्ध रूप', bold: true, size: 20, color: '16a34a' })] })]
          }),
          new TableCell({
            width: { size: 20, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: 'प्रकार', bold: true, size: 20 })] })]
          }),
          new TableCell({
            width: { size: 26, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: 'व्याकरणिक टिप्पणी', bold: true, size: 20 })] })]
          })
        ]
      }),
      ...result.corrections.map(
        (c) =>
          new TableRow({
            children: [
              new TableCell({
                children: [new Paragraph({ text: c.sn.toString() })]
              }),
              new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: c.original, strike: true, color: 'dc2626' })] })]
              }),
              new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: c.corrected, bold: true, color: '16a34a' })] })]
              }),
              new TableCell({
                children: [new Paragraph({ text: c.category })]
              }),
              new TableCell({
                children: [new Paragraph({ text: c.explanation })]
              })
            ]
          })
      )
    ];

    const table = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: tableRows
    });

    children.push(table);
  }

  // Footer note
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: 'नेपाल प्रज्ञा-प्रतिष्ठान एवं मानक नेपाली व्याकरणका नियम अनुसार AI द्वारा विश्लेषित।',
          italics: true,
          size: 18,
          color: '94a3b8'
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { before: 400 }
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {},
        children
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  const rawFileName = result.fileName ? result.fileName.replace(/\.[^/.]+$/, '') : 'nepali_shuddhi_document';
  saveAs(blob, `${rawFileName}_corrected.docx`);
}

/**
 * Download as plain text (.txt)
 */
export function exportToTxt(content: string, filename: string = 'corrected_text.txt') {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  saveAs(blob, filename);
}

/**
 * Copy text to clipboard with feedback
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Clipboard copy failed:', err);
    return false;
  }
}
