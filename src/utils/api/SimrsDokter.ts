import api from "./client";

export type SimrsDokterRingkasanResponse = {
  sukses: boolean;
  pesan?: string;
  belum_mapping?: boolean;
  poli_belum?: number;
  pasien_ranap?: number;
  konsultasi_belum?: number;
};

export type PasienPoliItem = {
  no_reg: string;
  no_rawat: string;
  no_rm: string;
  nm_pasien: string;
  jk: string;
  tgl_registrasi: string;
  jam_reg: string;
  nm_poli: string;
  stts: string;
  status_lanjut: string;
  umur: string;
};

export type PoliHariIniResponse = {
  sukses: boolean;
  pesan?: string;
  belum_mapping?: boolean;
  tanggal?: string;
  total?: number;
  total_belum?: number;
  total_sudah?: number;
  data?: PasienPoliItem[];
};

export type PasienRanapItem = {
  no_rawat: string;
  no_rm: string;
  nm_pasien: string;
  jk: string;
  kd_kamar: string;
  nm_bangsal: string;
  kelas: string;
  tgl_masuk: string;
  jam_masuk: string;
  diagnosa_awal: string;
  stts_pulang: string;
};

export type PasienRanapResponse = {
  sukses: boolean;
  pesan?: string;
  belum_mapping?: boolean;
  total?: number;
  data?: PasienRanapItem[];
};

export type KonsultasiMedikItem = {
  no_permintaan: string;
  no_rawat: string;
  no_rm: string;
  nm_pasien: string;
  jk: string;
  status_lanjut: string;
  nm_poli: string;
  tanggal: string;
  jenis_permintaan: string;
  kd_dokter_pengonsul: string;
  nm_dokter_pengonsul: string;
  diagnosa_kerja: string;
  uraian_konsultasi: string;
  sudah_dijawab: boolean;
  tgl_jawaban: string | null;
  diagnosa_jawaban: string | null;
  uraian_jawaban: string | null;
};

export type KonsultasiMedikResponse = {
  sukses: boolean;
  pesan?: string;
  belum_mapping?: boolean;
  total?: number;
  total_belum?: number;
  total_sudah?: number;
  data?: KonsultasiMedikItem[];
};

export type JawabKonsultasiPayload = {
  no_permintaan: string;
  diagnosa_kerja: string;
  uraian_jawaban: string;
};

export type JawabKonsultasiResponse = {
  sukses: boolean;
  pesan: string;
  data?: {
    no_permintaan: string;
    tgl_jawaban: string;
    diagnosa_jawaban: string;
    uraian_jawaban: string;
    sudah_dijawab: boolean;
  };
};

export const getRingkasanSimrsDokter =
  async (): Promise<SimrsDokterRingkasanResponse> => {
    const res = await api.get("/simrs/ringkasan");
    return res.data;
  };

export const getPoliHariIni = async (
  tanggal?: string,
): Promise<PoliHariIniResponse> => {
  const res = await api.get("/simrs/poli-hari-ini", {
    params: tanggal ? { tanggal } : undefined,
  });
  return res.data;
};

export const getPasienRanap = async (): Promise<PasienRanapResponse> => {
  const res = await api.get("/simrs/pasien-ranap");
  return res.data;
};

export const getKonsultasiMedik =
  async (): Promise<KonsultasiMedikResponse> => {
    const res = await api.get("/simrs/konsultasi-medik");
    return res.data;
  };

export const jawabKonsultasiMedik = async (
  payload: JawabKonsultasiPayload,
): Promise<JawabKonsultasiResponse> => {
  const res = await api.post("/simrs/konsultasi-medik/jawab", payload);
  return res.data;
};
