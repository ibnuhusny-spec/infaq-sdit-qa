import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StudentMonthSummary } from '../types';
import { formatDateId, formatMonthLabel, formatRupiah, getTodayIso } from './format';

async function loadLogoBase64(): Promise<string | null> {
  try {
    const res = await fetch('/logo.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function getStatusText(status: StudentMonthSummary['status']): string {
  if (status === 'lunas') return 'LUNAS';
  if (status === 'cicilan') return 'CICILAN';
  return 'BELUM LUNAS';
}

export function exportReportExcel(
  summaries: StudentMonthSummary[],
  billingMonth: string,
  filterLabel: string
): void {
  const monthLabel = formatMonthLabel(billingMonth);
  const totalTarget = summaries.reduce((s, x) => s + x.student.monthly_infaq, 0);
  const totalPaid = summaries.reduce((s, x) => s + x.totalPaid, 0);
  const totalRemaining = summaries.reduce((s, x) => s + x.remaining, 0);

  const headerRows: (string | number)[][] = [
    ["LAPORAN INFAQ BULANAN — SDIT QURRATU A'YUN"],
    [`Periode: ${monthLabel}`, `Filter: ${filterLabel}`, `Tanggal Cetak: ${formatDateId(getTodayIso())}`],
    [
      `Total Target: ${formatRupiah(totalTarget)}`,
      `Total Terkumpul: ${formatRupiah(totalPaid)}`,
      `Total Sisa: ${formatRupiah(totalRemaining)}`,
      `Jumlah Siswa: ${summaries.length}`,
    ],
    [],
    [
      'No',
      'Nama Siswa',
      'Kelas',
      'NISN',
      'Wali Murid',
      'No. WhatsApp',
      'Kategori',
      'Tarif Infaq (Rp)',
      'Sudah Dibayar (Rp)',
      'Sisa Tagihan (Rp)',
      'Status',
    ],
  ];

  const dataRows = summaries.map((item, idx) => [
    idx + 1,
    item.student.name,
    item.student.class_name,
    item.student.nis || '-',
    item.student.parent_name,
    item.student.parent_wa,
    item.student.infaq_category,
    item.student.monthly_infaq,
    item.totalPaid,
    item.remaining,
    getStatusText(item.status),
  ]);

  const totalRow = [
    '',
    'TOTAL',
    '',
    '',
    '',
    '',
    '',
    totalTarget,
    totalPaid,
    totalRemaining,
    '',
  ];

  const ws = XLSX.utils.aoa_to_sheet([...headerRows, ...dataRows, totalRow]);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 8 },
    { wch: 14 },
    { wch: 22 },
    { wch: 16 },
    { wch: 15 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan Infaq');
  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  XLSX.writeFile(wb, `Laporan-Infaq-SDIT-QA-${billingMonth}-${safeFilter}.xlsx`);
}

export async function exportReportPdf(
  summaries: StudentMonthSummary[],
  billingMonth: string,
  filterLabel: string
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const monthLabel = formatMonthLabel(billingMonth);

  const totalTarget = summaries.reduce((s, x) => s + x.student.monthly_infaq, 0);
  const totalPaid = summaries.reduce((s, x) => s + x.totalPaid, 0);
  const totalRemaining = summaries.reduce((s, x) => s + x.remaining, 0);
  const lunasCount = summaries.filter((x) => x.status === 'lunas').length;

  // Full-colour emerald header banner
  doc.setFillColor(4, 120, 87); // emerald-700
  doc.roundedRect(12, 10, pageWidth - 24, 26, 4, 4, 'F');

  const logoBase64 = await loadLogoBase64();
  if (logoBase64) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(16, 13, 20, 20, 3, 3, 'F');
    doc.addImage(logoBase64, 'PNG', 17.5, 14.5, 17, 17);
  }

  const textStartX = logoBase64 ? 41 : 18;
  doc.setTextColor(209, 250, 229);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('LAPORAN PERTANGGUNGJAWABAN INFAQ BULANAN', textStartX, 18);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text("SDIT QURRATU A'YUN", textStartX, 24.5);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Periode: ${monthLabel}   |   Filter: ${filterLabel}`, textStartX, 31);

  // 4 Full-colour Summary KPI Cards
  const cardY = 40;
  const cardGap = 3;
  const cardW = (pageWidth - 24 - cardGap * 3) / 4;
  const cards = [
    {
      label: 'Target Infaq',
      value: formatRupiah(totalTarget),
      bg: [241, 245, 249] as [number, number, number],
      text: [30, 41, 59] as [number, number, number],
    },
    {
      label: 'Sudah Terkumpul',
      value: formatRupiah(totalPaid),
      bg: [236, 253, 245] as [number, number, number],
      text: [4, 120, 87] as [number, number, number],
    },
    {
      label: 'Sisa Tagihan',
      value: formatRupiah(totalRemaining),
      bg: [255, 241, 242] as [number, number, number],
      text: [190, 18, 60] as [number, number, number],
    },
    {
      label: 'Siswa Lunas',
      value: `${lunasCount} / ${summaries.length}`,
      bg: [240, 253, 250] as [number, number, number],
      text: [15, 118, 110] as [number, number, number],
    },
  ];

  cards.forEach((c, idx) => {
    const x = 12 + idx * (cardW + cardGap);
    doc.setFillColor(...c.bg);
    doc.roundedRect(x, cardY, cardW, 15, 2.5, 2.5, 'F');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(c.label, x + 3, cardY + 5.2);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...c.text);
    doc.text(c.value, x + 3, cardY + 11.5);
  });

  // Table
  const tableBody = summaries.map((item, idx) => [
    String(idx + 1),
    item.student.name,
    item.student.class_name,
    item.student.parent_name,
    formatRupiah(item.student.monthly_infaq),
    formatRupiah(item.totalPaid),
    formatRupiah(item.remaining),
    getStatusText(item.status),
  ]);

  autoTable(doc, {
    startY: 59,
    margin: { left: 12, right: 12 },
    head: [['No', 'Nama Siswa', 'Kls', 'Wali Murid', 'Tarif', 'Dibayar', 'Sisa', 'Status']],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.3,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { cellWidth: 38, fontStyle: 'bold' },
      2: { halign: 'center', cellWidth: 12 },
      3: { cellWidth: 34 },
      4: { halign: 'right', cellWidth: 23 },
      5: { halign: 'right', cellWidth: 23 },
      6: { halign: 'right', cellWidth: 23 },
      7: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 7) {
        const val = String(data.cell.raw);
        if (val === 'LUNAS') {
          data.cell.styles.textColor = [4, 120, 87];
          data.cell.styles.fillColor = [236, 253, 245];
        } else if (val === 'CICILAN') {
          data.cell.styles.textColor = [180, 83, 9];
          data.cell.styles.fillColor = [255, 251, 235];
        } else {
          data.cell.styles.textColor = [190, 18, 60];
          data.cell.styles.fillColor = [255, 241, 242];
        }
      }
    },
  });

  // Signature block at bottom of last page
  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;
  const pageHeight = doc.internal.pageSize.getHeight();
  let signY = finalY + 12;
  if (signY + 32 > pageHeight - 10) {
    doc.addPage();
    signY = 20;
  }

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Dicetak pada: ${formatDateId(getTodayIso())}`, 12, signY);

  doc.setTextColor(30, 41, 59);
  doc.text('Mengetahui,', 25, signY + 8);
  doc.setFont('helvetica', 'bold');
  doc.text("Kepala Sekolah / Yayasan", 25, signY + 13);
  doc.setFont('helvetica', 'normal');
  doc.text('( _________________________ )', 20, signY + 30);

  doc.text('Dibuat oleh,', pageWidth - 70, signY + 8);
  doc.setFont('helvetica', 'bold');
  doc.text("Bendahara SDIT Qurratu A'yun", pageWidth - 70, signY + 13);
  doc.setFont('helvetica', 'normal');
  doc.text('( _________________________ )', pageWidth - 72, signY + 30);

  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`Laporan-Infaq-SDIT-QA-${billingMonth}-${safeFilter}.pdf`);
}
