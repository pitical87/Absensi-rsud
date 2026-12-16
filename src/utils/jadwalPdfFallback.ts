import type { JadwalMingguanItem } from "./api/Attendence";

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function escapePdfText(input: string): string {
  // Normalisasi ke ASCII aman untuk font Type1 Helvetica bawaan PDF
  const clean = input
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
  return clean;
}

function formatTanggalId(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 1))}.`;
}

export function buildJadwalFallbackPdfBlob(params: {
  bulan: number;
  tahun: number;
  namaPegawai: string;
  nip?: string;
  unitKerja?: string;
  jabatan?: string;
  rows: JadwalMingguanItem[];
}): Blob {
  const { bulan, tahun, namaPegawai, nip, unitKerja, jabatan, rows } = params;
  const namaBulan = (BULAN_ID[bulan - 1] ?? String(bulan)).toUpperCase();

  // Ukuran A4 dalam point (595 x 842), koordinat Y dari bawah ke atas
  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 40;
  const tableWidth = pageWidth - marginX * 2; // 515

  const ops: string[] = [];

  const drawText = (
    text: string,
    x: number,
    y: number,
    size: number,
    bold = false,
    gray = 0,
  ) => {
    ops.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${gray} g 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${escapePdfText(text)}) Tj ET`,
    );
  };

  const drawCenteredText = (
    text: string,
    centerX: number,
    y: number,
    size: number,
    bold = false,
  ) => {
    const approxWidth = text.length * size * (bold ? 0.54 : 0.5);
    drawText(text, Math.max(marginX, centerX - approxWidth / 2), y, size, bold);
  };

  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width = 0.6,
    gray = 0,
  ) => {
    ops.push(
      `${width} w ${gray} G ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`,
    );
  };

  const drawFillRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
  ) => {
    ops.push(
      `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f 0 g`,
    );
  };

  // Header
  drawCenteredText("PEMERINTAH KABUPATEN MERAUKE", pageWidth / 2, 804, 11, false);
  drawCenteredText(
    "RUMAH SAKIT UMUM DAERAH KELAS C MERAUKE",
    pageWidth / 2,
    789,
    11.5,
    true,
  );
  drawLine(marginX, 780, pageWidth - marginX, 780, 1.5, 0);

  drawCenteredText("JADWAL SHIFT KERJA PEGAWAI", pageWidth / 2, 761, 10.5, true);
  drawCenteredText(`BULAN : ${namaBulan} ${tahun}`, pageWidth / 2, 748, 9, false);

  // Identitas
  drawText("NAMA PEGAWAI", marginX, 728, 8.5, false);
  drawText(`: ${truncateText(namaPegawai || "-", 32)}`, marginX + 78, 728, 8.5, true);
  drawText("UNIT KERJA", marginX + 275, 728, 8.5, false);
  drawText(`: ${truncateText(unitKerja || "RSUD Merauke", 30)}`, marginX + 338, 728, 8.5, false);

  drawText("NIP", marginX, 715, 8.5, false);
  drawText(`: ${nip || "-"}`, marginX + 78, 715, 8.5, false);
  drawText("JABATAN", marginX + 275, 715, 8.5, false);
  drawText(`: ${truncateText(jabatan || "-", 30)}`, marginX + 338, 715, 8.5, false);

  // Definisi kolom tabel
  const colWidths = [30, 130, 75, 75, 75, 130]; // total = 515
  const colX: number[] = [marginX];
  for (let i = 0; i < colWidths.length; i++) {
    colX.push(colX[i] + colWidths[i]);
  }

  const headerTop = 702;
  const headerHeight = 18;
  const rowHeight = 18;

  // Header tabel
  drawFillRect(marginX, headerTop - headerHeight, tableWidth, headerHeight, 0.94, 0.96, 0.99);
  const headers = ["NO", "HARI / TANGGAL", "SHIFT", "JAM MASUK", "JAM PULANG", "KETERANGAN"];
  headers.forEach((label, idx) => {
    const center = colX[idx] + colWidths[idx] / 2;
    drawCenteredText(label, center, headerTop - 12, 8, true);
  });

  // Baris jadwal
  let totalMasuk = 0;
  let totalLibur = 0;
  const shiftCounts: Record<string, number> = {};

  rows.forEach((row, index) => {
    const rowTop = headerTop - headerHeight - index * rowHeight;
    const rowBottom = rowTop - rowHeight;
    const textY = rowBottom + 5.5;
    const isMinggu = row.hari.toLowerCase() === "minggu";

    if (isMinggu) {
      drawFillRect(colX[1], rowBottom, colWidths[1], rowHeight, 0.99, 0.91, 0.91);
    }

    const noText = String(index + 1);
    const hariTgl = `${row.hari}, ${formatTanggalId(row.tanggal)}`;
    let shiftLabel = "-";
    let jamMasuk = "-";
    let jamPulang = "-";
    let ket = "Libur / Tidak terjadwal";

    if (row.shift) {
      totalMasuk++;
      shiftLabel = row.shift.kategori;
      shiftCounts[shiftLabel] = (shiftCounts[shiftLabel] ?? 0) + 1;
      jamMasuk = row.shift.jam_masuk;
      jamPulang = row.shift.jam_pulang;
      ket = "";
    } else {
      totalLibur++;
    }

    drawCenteredText(noText, colX[0] + colWidths[0] / 2, textY, 8, false);
    drawText(truncateText(hariTgl, 24), colX[1] + 5, textY, 8, isMinggu);
    drawCenteredText(shiftLabel, colX[2] + colWidths[2] / 2, textY, 8, Boolean(row.shift));
    drawCenteredText(jamMasuk, colX[3] + colWidths[3] / 2, textY, 8, false);
    drawCenteredText(jamPulang, colX[4] + colWidths[4] / 2, textY, 8, false);
    drawText(truncateText(ket, 26), colX[5] + 5, textY, 7.8, false, row.shift ? 0 : 0.35);

    drawLine(marginX, rowBottom, pageWidth - marginX, rowBottom, 0.5, 0.2);
  });

  const tableBottom = headerTop - headerHeight - rows.length * rowHeight;

  // Garis border luar & vertikal tabel
  drawLine(marginX, headerTop, pageWidth - marginX, headerTop, 1, 0);
  drawLine(marginX, headerTop - headerHeight, pageWidth - marginX, headerTop - headerHeight, 1, 0);
  drawLine(marginX, tableBottom, pageWidth - marginX, tableBottom, 1, 0);
  colX.forEach((x, idx) => {
    const isOuter = idx === 0 || idx === colX.length - 1;
    drawLine(x, headerTop, x, tableBottom, isOuter ? 1 : 0.5, isOuter ? 0 : 0.2);
  });

  // Ringkasan
  const rincian = Object.entries(shiftCounts)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");
  const summaryText = `Ringkasan: ${totalMasuk} hari terjadwal${rincian ? ` (${rincian})` : ""} | ${totalLibur} hari libur / tidak terjadwal`;
  const summaryY = Math.max(36, tableBottom - 18);
  drawText(summaryText, marginX, summaryY, 8.2, true);

  const streamContent = ops.join("\n");
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(streamContent);

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n";
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let byteOffset = encoder.encode(header).length;

  for (const obj of objects) {
    offsets.push(byteOffset);
    parts.push(obj);
    byteOffset += encoder.encode(obj).length;
  }

  const xrefStart = byteOffset;
  parts.push(`xref\n0 ${objects.length + 1}\n`);
  parts.push("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    parts.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  parts.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`,
  );

  return new Blob([parts.join("")], { type: "application/pdf" });
}
