import { PDFPreviewComponent } from './PDFPreviewComponent';

interface PdfMetadataPreviewProps {
  file: File | null;
  className?: string;
}

export function PdfMetadataPreview({ file, className = '' }: PdfMetadataPreviewProps) {
  return <PDFPreviewComponent file={file} className={className} />;
}
