import api from "./client";
import type { CekLupaAbsenResponse } from "../../types/LupaAbsenType";

export type ApprovalTotals = {
  izin: number;
  lembur: number;
  perubahan_jadwal: number;
  lupa_absen: number;
};

export type DashboardResponse = {
  sukses: boolean;
  tema_aplikasi?: string;
  status: {
    sukses: boolean;
    absen_masuk: {
      waktu: string;
      status: string;
      menit_terlambat?: number;
      bintang?: number | null;
    } | null;
    absen_pulang: {
      waktu: string;
      status: string;
      menit_awal: number;
      bintang: number | null;
    } | null;
    bintang_harian: number | null;
  } | null;
  jadwal: {
    sukses: boolean;
    shift: {
      id: number;
      kategori: string;
      jam_masuk: string;
      jam_pulang: string;
    } | null;
    izinkan_pilih?: boolean;
  } | null;
  jadwal_besok?: {
    sukses: boolean;
    tanggal: string;
    shift: {
      id: number;
      kategori: string;
      jam_masuk: string;
      jam_pulang: string;
    } | null;
  } | null;
  riwayat: {
    sukses: boolean;
    riwayat: Array<{
      tanggal: string;
      hari: string;
      tanggal_label: string;
      jam_masuk: string;
      jam_pulang: string | null;
      status: string;
      status_pulang: string | null;
      menit_terlambat: number;
      menit_awal_pulang: number;
      bintang_masuk: number | null;
      bintang_pulang: number | null;
      bintang_harian: number | null;
    }>;
  } | null;
  izin_today: {
    sukses: boolean;
    hasLeave: boolean;
    izin: unknown;
  } | null;
  lupa_absen: CekLupaAbsenResponse | null;
  statistik: {
    sukses: boolean;
    kehadiran: { persen: number; hadir: number; target: number };
    jam_kerja: { total_jam: number; target_jam: number };
    ketepatan: { tepat_masuk: number; tepat_pulang: number };
    bintang_bulanan: number | null;
  } | null;
  approval_totals: ApprovalTotals | null;
};

export async function getDashboard(): Promise<DashboardResponse> {
  const res = await api.get<DashboardResponse>("/dashboard");
  return res.data;
}
