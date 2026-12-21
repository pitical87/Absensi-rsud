import api from "./client";
import type { GpsSample } from "../GeoLocation";

export const getAbsenSesi = async (): Promise<{
  sukses: boolean;
  nonce: string;
  expires_in: number;
  server_time: number;
}> => {
  const res = await api.get("/absen/sesi", { timeout: 8_000 });
  return res.data;
};

export const absen = async (data: {
  tipe: "datang" | "pulang";
  lat: number;
  lng: number;
  akurasi?: number;
  foto?: string;
  nonce?: string;
  client_request_id?: string;
  gps_samples?: GpsSample[];
  gps_anomali?: string[];
}) => {
  // Timeout lebih longgar (45 detik) untuk upload foto selfie di jaringan 2G/3G
  const response = await api.post("/absen", data, { timeout: 45_000 });
  return response.data;
};

export const getStatus = async () => {
  const res = await api.get("/status");
  return res.data;
};

export const getAttRecords = async () => {
  const res = await api.get("/riwayat");
  return res.data;
};

export const getStatistic = async () => {
  const res = await api.get("/statistik");
  return res.data;
};

export const getPerformaBulan = async (params?: { bulan?: number; tahun?: number }) => {
  const res = await api.get("/performa/bulan", { params });
  return res.data;
};

export const getJadwal = async () => {
  const res = await api.get("/jadwal");
  return res.data;
};

export const rekapAbsensi = async (bulan: number, tahun: number) => {
  const res = await api.get(`rekap?bulan=${bulan}&tahun=${tahun}`);
  return res.data;
};

export const rekapSayaPdf = async (
  bulan: number,
  tahun: number,
): Promise<Blob> => {
  const res = await api.get("/rekap/pdf", {
    params: { bulan, tahun },
    responseType: "blob",
  });
  return res.data;
};

export const rekapBawahanPdf = async (
  bulan: number,
  tahun: number,
  userIds: number[],
): Promise<Blob> => {
  const res = await api.get("/rekap/bawahan/pdf", {
    params: {
      bulan,
      tahun,
      user_ids: userIds.join(","),
    },
    responseType: "blob",
  });
  return res.data;
};

export type JadwalMingguanItem = {
  tanggal: string;
  hari: string;
  shift: {
    id: number;
    kategori: string;
    jam_masuk: string;
    jam_pulang: string;
  } | null;
};

export type JadwalMingguanRes = {
  sukses: boolean;
  periode?: { mulai: string; sampai: string };
  data?: JadwalMingguanItem[];
};

export const getJadwalMingguan = async (
  mulai?: string,
): Promise<JadwalMingguanRes> => {
  const res = await api.get("/jadwal/mingguan", {
    params: mulai ? { mulai } : undefined,
  });
  return res.data;
};

export const getJadwalBulanan = async (
  bulan: number,
  tahun: number,
): Promise<JadwalMingguanRes> => {
  const res = await api.get("/jadwal/bulanan", { params: { bulan, tahun } });
  return res.data;
};

export const jadwalSayaPdf = async (
  bulan: number,
  tahun: number,
): Promise<Blob> => {
  const res = await api.get("/jadwal/pdf", {
    params: { bulan, tahun },
    responseType: "blob",
  });
  return res.data;
};

export type PegawaiTeladanItem = {
  peringkat: number;
  pegawai_id: number;
  nama: string;
  unit: string | null;
  hari_tercatat: number;
  hari_jadwal?: number;
  hari_pembagi?: number;
  total_bintang: number;
  rata_bintang: number;
  tepat_waktu_masuk?: number;
  total_menit_kerja?: number;
  total_jam_kerja?: number;
  menit_kerja_efektif?: number;
  jam_kerja_efektif?: number;
  target_jam_jadwal?: number;
  hari_logbook?: number;
  logbook_lengkap?: boolean;
  skor_ketepatan?: number;
  skor_logbook?: number;
  skor_jam_kerja?: number;
  skor_kinerja?: number;
  skor_total?: number;
  jumlah_telat: number;
  hari_bintang_lima: number;
};

export type PegawaiTeladanRes = {
  sukses: boolean;
  periode: {
    bulan: number;
    tahun: number;
    label: string;
  };
  daftar: PegawaiTeladanItem[];
};

export const getPegawaiTeladan = async (params?: {
  bulan?: number;
  tahun?: number;
}): Promise<PegawaiTeladanRes> => {
  const res = await api.get("/pegawai-teladan", { params });
  return res.data;
};
