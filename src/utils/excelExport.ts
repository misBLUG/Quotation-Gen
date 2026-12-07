import type { Quotation } from '../data/quotations';

export async function exportQuotationExcel(quotation: Quotation): Promise<void> {
  const res = await fetch('/api/quotation/export/excel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(quotation),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => 'Failed to export Excel');
    throw new Error(errText || 'Failed to export Excel');
  }
  const blob = await res.blob();
  const safeId = (quotation.id || 'Bluestream_Quotation').replace(
    /[^A-Za-z0-9_-]/g,
    '_',
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeId}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
