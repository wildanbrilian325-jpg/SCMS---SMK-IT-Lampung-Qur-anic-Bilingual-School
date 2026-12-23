import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { AwardEntry, RewardEntry, SantriRecord, SystemSettings } from '../types';

export function exportToExcel(filename: string, rows: Record<string, unknown>[], sheetName = 'Data'): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
}

export function exportTableToPdf(
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  filename: string,
  settings?: SystemSettings
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const schoolName = settings?.schoolName || "SMK IT Lampung Qur'anic Bilingual School";

  // Top Emerald & Gold Header Bar
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 297, 22, 'F');
  doc.setFillColor(197, 150, 44);
  doc.rect(0, 22, 297, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(schoolName.toUpperCase(), 14, 10);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Student Character Management System (SCMS)', 14, 16);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 33);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(subtitle, 14, 39);

  autoTable(doc, {
    startY: 44,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [6, 78, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [245, 248, 246],
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 150;
  const sigY = Math.min(finalY + 14, 178);
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`, 14, sigY);
  doc.text('Mengetahui,', 230, sigY);
  doc.text('Kepala Kesiswaan / Pimpinan', 230, sigY + 5);
  doc.text(settings?.kesiswaanHeadName || '_______________________', 230, sigY + 20);

  doc.save(`${filename}.pdf`);
}

export function generateAwardCertificatePdf(award: AwardEntry, settings?: SystemSettings): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const schoolName = settings?.schoolName || "SMK IT Lampung Qur'anic Bilingual School";

  // Elegant Emerald & Gold Frame
  doc.setDrawColor(6, 78, 59);
  doc.setLineWidth(3);
  doc.rect(8, 8, 281, 194);
  doc.setDrawColor(197, 150, 44);
  doc.setLineWidth(1);
  doc.rect(12, 12, 273, 186);

  // Corner decorative lines
  doc.setFillColor(6, 78, 59);
  doc.rect(12, 12, 273, 24, 'F');
  doc.setFillColor(197, 150, 44);
  doc.rect(12, 36, 273, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(schoolName.toUpperCase(), 148.5, 23, { align: 'center' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text("Building Noble Character, Discipline, Achievement, and Qur'anic Generation", 148.5, 31, { align: 'center' });

  doc.setTextColor(197, 150, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PIAGAM PENGHARGAAN', 148.5, 58, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Nomor: ${award.certificateNumber || 'SCMS/LQBS/2026/-'}`, 148.5, 66, { align: 'center' });

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.text('Diberikan dengan penuh rasa bangga kepada:', 148.5, 82, { align: 'center' });

  doc.setTextColor(6, 78, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(award.recipientLabel || award.santriName || '-', 148.5, 100, { align: 'center' });

  doc.setDrawColor(197, 150, 44);
  doc.setLineWidth(0.6);
  doc.line(70, 105, 227, 105);

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Sebagai:', 148.5, 118, { align: 'center' });

  doc.setTextColor(180, 83, 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(award.program.toUpperCase(), 148.5, 129, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Periode: ${award.period}`, 148.5, 139, { align: 'center' });
  if (award.reason) {
    doc.text(award.reason, 148.5, 147, { align: 'center', maxWidth: 210 });
  }

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(`Lampung, ${award.issuedDate || new Date().toISOString().slice(0, 10)}`, 225, 162, { align: 'center' });
  doc.text('Pimpinan Pesantren', 225, 168, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(award.approvedByName || settings?.headmasterName || 'Pimpinan Pesantren', 225, 186, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.text('Admin Kesiswaan / SCMS', 72, 168, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(settings?.kesiswaanHeadName || 'Bagian Kesiswaan', 72, 186, { align: 'center' });

  doc.save(`Piagam_${(award.santriName || award.recipientLabel).replace(/\s+/g, '_')}.pdf`);
}

export function generateRewardCertificatePdf(reward: RewardEntry, settings?: SystemSettings): void {
  generateAwardCertificatePdf(
    {
      id: reward.id,
      program: reward.categoryName,
      santriName: reward.santriName,
      recipientLabel: `${reward.santriName} (${reward.santriKelas || '-'})`,
      period: reward.eventDate,
      reason: `Apresiasi +${reward.points} poin karakter (${reward.categoryGroup}). ${reward.description || ''}`,
      status: 'DITERBITKAN',
      certificateNumber: `RWD/${reward.id.slice(-6).toUpperCase()}`,
      approvedByName: reward.verifierName || settings?.headmasterName,
      issuedDate: reward.eventDate,
      createdAt: reward.createdAt,
      updatedAt: reward.updatedAt,
    },
    settings
  );
}

export function generateSantriProfilePdf(santri: SantriRecord, settings?: SystemSettings): void {
  exportTableToPdf(
    `Profil Karakter Santri: ${santri.fullName}`,
    `NIS: ${santri.nis} · NISN: ${santri.nisn} · Kelas: ${santri.kelasName} · Asrama: ${santri.asramaName}`,
    ['Atribut', 'Keterangan'],
    [
      ['Nama Lengkap', santri.fullName],
      ['NIS / NISN', `${santri.nis} / ${santri.nisn}`],
      ['Jenis Kelamin', santri.gender === 'L' ? 'Laki-laki' : 'Perempuan'],
      ['Kelas / Jurusan', `${santri.kelasName} · ${santri.jurusan}`],
      ['Asrama / Blok / Kamar', `${santri.asramaName} · Blok ${santri.blok || '-'} · Kamar ${santri.kamarNumber || '-'}`],
      ['Halaqah & Capaian Tahfidz', `${santri.halaqahGroup || '-'} · ${santri.tahfidzProgressJuz || 0} Juz`],
      ['Wali Santri', `${santri.waliName || '-'} (${santri.waliWhatsapp || '-'})`],
      ['Musyrif / Musyrifah', santri.musyrifName || '-'],
      ['Total Reward', `+${santri.totalReward} poin`],
      ['Total Pelanggaran Terverifikasi', `-${santri.totalViolation} poin`],
      ['Poin Akhir & Indikator Status', `${santri.finalPoints} poin · ${santri.tier}`],
    ],
    `Profil_${santri.nis}_${santri.fullName.replace(/\s+/g, '_')}`,
    settings
  );
}
