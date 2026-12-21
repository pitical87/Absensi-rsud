import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { BiCheckCircle, BiServer } from "react-icons/bi";
import {
  IoArrowBack,
  IoBusinessOutline,
  IoCloseOutline,
  IoPencilOutline,
  IoPersonOutline,
  IoSaveOutline,
} from "react-icons/io5";
import TopNavbar from "../components/Client Page/TopNavbar";
import MappingSimrsModal from "../components/Client Page/MappingSimrsModal";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import Skeleton from "../components/Skeleton";
import {
  STATUS_PEGAWAI_OPTIONS,
  updateProfile,
  type UpdateProfileData,
} from "../utils/api/Authentication";
import { getMappingSimrs, tesMappingSimrs } from "../utils/api/MappingSimrs";

const AGAMA = ["Katolik", "Kristen", "Islam", "Hindu", "Budha", "Lainnya"];

const JK = ["Laki-Laki", "Perempuan"];

const inputCls =
  "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

function formatTanggal(value?: string): string {
  if (!value) return "-";
  const [y, m, d] = value.split("-");
  if (!y || !m || !d) return value;
  return `${d}-${m}-${y}`;
}

export default function ProfilPage() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingSimrs, setLoadingSimrs] = useState(true);
  const [simrsTermapping, setSimrsTermapping] = useState(false);
  const [simrsUserId, setSimrsUserId] = useState<string | null>(null);
  const [showMappingSimrs, setShowMappingSimrs] = useState(false);
  const [testingSimrs, setTestingSimrs] = useState(false);
  const [hasilTesSimrs, setHasilTesSimrs] = useState<{
    tipe: "ok" | "warn" | "err";
    teks: string;
  } | null>(null);
  const [form, setForm] = useState<UpdateProfileData>({
    nama_lengkap: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    jenis_kelamin: "",
    agama: "",
    email: "",
    no_hp: "",
    nip: "",
    status_pegawai: "Non-PNS",
  });

  useEffect(() => {
    let aktif = true;
    getMappingSimrs()
      .then((res) => {
        if (!aktif) return;
        if (res.sukses) {
          setSimrsTermapping(res.termapping);
          setSimrsUserId(res.simrs_user_id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (aktif) setLoadingSimrs(false);
      });
    return () => {
      aktif = false;
    };
  }, []);

  const handleTesSimrs = async () => {
    setTestingSimrs(true);
    setHasilTesSimrs(null);
    try {
      const res = await tesMappingSimrs();
      if (!res.sukses) {
        setHasilTesSimrs({
          tipe: "err",
          teks: res.pesan || "Gagal terhubung ke database SIMRS.",
        });
      } else if (!res.data) {
        setHasilTesSimrs({
          tipe: "warn",
          teks: "ID SIMRS tidak ditemukan pada database SIMRS.",
        });
      } else {
        setHasilTesSimrs({
          tipe: "ok",
          teks: `Terhubung: ${res.data.nik} — ${res.data.nama}`,
        });
      }
    } catch {
      setHasilTesSimrs({ tipe: "err", teks: "Terjadi kesalahan jaringan." });
    } finally {
      setTestingSimrs(false);
    }
  };

  const set = (key: keyof UpdateProfileData) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const userInitials =
    user?.nama_lengkap
      ?.split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "??";

  const bukaEdit = () => {
    setForm({
      nama_lengkap: user?.nama_lengkap ?? "",
      tempat_lahir: user?.tempat_lahir ?? "",
      tanggal_lahir: user?.tanggal_lahir ?? "",
      jenis_kelamin: user?.jenis_kelamin ?? "",
      agama: user?.agama ?? "",
      email: user?.email ?? "",
      no_hp: user?.no_hp ?? "",
      nip: user?.nip ?? "",
      status_pegawai: user?.status_pegawai || "Non-PNS",
    });
    setEditing(true);
  };

  const batalEdit = () => {
    setEditing(false);
  };

  const simpan = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      const payload: UpdateProfileData = {
        nama_lengkap: form.nama_lengkap.trim(),
        tempat_lahir: form.tempat_lahir?.trim() || null,
        tanggal_lahir: form.tanggal_lahir || null,
        jenis_kelamin: form.jenis_kelamin || null,
        agama: form.agama || null,
        email: form.email.trim(),
        no_hp: form.no_hp?.trim() || null,
        nip: form.nip?.trim() || null,
        status_pegawai: form.status_pegawai || user.status_pegawai || "Non-PNS",
      };
      const res = await updateProfile(payload);
      setUser({
        ...user,
        nama_lengkap: payload.nama_lengkap,
        email: payload.email,
        tempat_lahir: payload.tempat_lahir ?? undefined,
        tanggal_lahir: payload.tanggal_lahir ?? undefined,
        jenis_kelamin: payload.jenis_kelamin ?? undefined,
        agama: payload.agama ?? undefined,
        no_hp: payload.no_hp ?? undefined,
        nip: payload.nip ?? undefined,
        status_pegawai:
          res?.user?.status_pegawai ??
          payload.status_pegawai ??
          user.status_pegawai,
      });
      toast.success(res?.pesan || "Profil berhasil diperbarui.");
      setEditing(false);
    } catch (err) {
      const pesan = (
        err as {
          response?: { data?: { pesan?: string } };
        }
      )?.response?.data?.pesan;
      toast.error(pesan || "Gagal memperbarui profil. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const nilaiPribadi: { label: string; value?: string }[] = [
    { label: "Tempat Lahir", value: user?.tempat_lahir },
    {
      label: "Tanggal Lahir",
      value: formatTanggal(user?.tanggal_lahir?.slice(0, 10)),
    },
    { label: "Jenis Kelamin", value: user?.jenis_kelamin },
    { label: "Agama", value: user?.agama },
    { label: "No. HP", value: user?.no_hp },
    { label: "Email", value: user?.email },
    { label: "NIP", value: user?.nip },
  ];

  const nilaiStruktur: { label: string; value: string }[] = [
    { label: "Unit Kerja", value: user?.unit_kerja?.nama ?? "-" },
    { label: "Sub Unit", value: user?.sub_unit?.nama ?? "-" },
    { label: "Profesi", value: user?.profesi?.nama ?? "-" },
    { label: "Jabatan", value: user?.jabatan?.nama ?? "-" },
    { label: "Posisi", value: user?.posisi || "-" },
    { label: "Status Pegawai", value: user?.status_pegawai || "-" },
  ];

  return (
    <>
      <TopNavbar />

      <section className="px-6 py-2 pb-10 flex flex-col gap-2">
        {/* Header — seragam dengan Lembur / Perubahan Jadwal / Kelola Jadwal */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl shrink-0">
            <IoPersonOutline />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-semibold text-gray-800">Profil Saya</h1>
            <p className="text-sm text-gray-500">
              Informasi akun dan data pribadi Anda.
            </p>
          </div>
          <button
            type="button"
            aria-label="Kembali"
            onClick={() => navigate("/")}
            className="w-11 h-11 rounded-2xl bg-gray-100 text-gray-600 flex items-center justify-center text-xl hover:bg-gray-200 transition shrink-0 active:scale-95">
            <IoArrowBack />
          </button>
        </div>

        {/* Kartu Identitas Ringkas */}
        <div className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 p-5 text-white shadow-sm">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-lg font-bold">
            {userInitials}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-tight break-words">
              {user?.nama_lengkap}
            </h2>

            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {user?.posisi && (
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">
                  {user.posisi}
                </span>
              )}
              {user?.status_pegawai && (
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">
                  {user.status_pegawai}
                </span>
              )}
            </div>

            <p className="mt-1.5 truncate text-xs text-blue-100">
              {user?.email}
            </p>
          </div>
        </div>

        {editing ? (
          <form
            onSubmit={simpan}
            className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl shrink-0">
                  <IoPencilOutline />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-gray-800">
                    Edit Data Pribadi
                  </h2>
                  <p className="text-xs text-gray-500">
                    Perbarui informasi pribadi Anda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Batal edit"
                onClick={batalEdit}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-gray-200 shrink-0 active:scale-95">
                <IoCloseOutline className="text-xl" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 after:content-['*'] after:text-red-500 after:ml-1">
                Nama Lengkap
              </label>
              <input
                className={inputCls}
                value={form.nama_lengkap}
                onChange={(e) => set("nama_lengkap")(e.target.value)}
                placeholder="Nama lengkap"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Tempat Lahir
                </label>
                <input
                  className={inputCls}
                  value={form.tempat_lahir ?? ""}
                  onChange={(e) => set("tempat_lahir")(e.target.value)}
                  placeholder="Kota lahir"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.tanggal_lahir?.slice(0, 10) ?? ""}
                  onChange={(e) => set("tanggal_lahir")(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Jenis Kelamin
                </label>
                <select
                  className={inputCls}
                  value={form.jenis_kelamin ?? ""}
                  onChange={(e) => set("jenis_kelamin")(e.target.value)}>
                  <option value="">Pilih</option>
                  {JK.map((jk) => (
                    <option key={jk} value={jk}>
                      {jk}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Agama
                </label>
                <select
                  className={inputCls}
                  value={form.agama ?? ""}
                  onChange={(e) => set("agama")(e.target.value)}>
                  <option value="">Pilih</option>
                  {AGAMA.map((agama) => (
                    <option key={agama} value={agama}>
                      {agama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  No. HP
                </label>
                <input
                  className={inputCls}
                  value={form.no_hp ?? ""}
                  onChange={(e) => set("no_hp")(e.target.value)}
                  placeholder="08xxxx"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  NIP
                </label>
                <input
                  className={inputCls}
                  value={form.nip ?? ""}
                  onChange={(e) => set("nip")(e.target.value)}
                  placeholder="Nomor induk pegawai"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 after:content-['*'] after:text-red-500 after:ml-1">
                Status Pegawai
              </label>
              <select
                className={inputCls}
                value={form.status_pegawai ?? "Non-PNS"}
                onChange={(e) => set("status_pegawai")(e.target.value)}
                required>
                {STATUS_PEGAWAI_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 after:content-['*'] after:text-red-500 after:ml-1">
                Email
              </label>
              <input
                type="email"
                className={inputCls}
                value={form.email}
                onChange={(e) => set("email")(e.target.value)}
                placeholder="nama@email.com"
                required
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={batalEdit}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 active:scale-[0.96]">
                <IoCloseOutline className="text-lg" />
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.96] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500">
                {submitting ? (
                  <Spinner />
                ) : (
                  <>
                    <IoSaveOutline className="text-lg" />
                    Simpan
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Data Pribadi */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl shrink-0">
                    <IoPersonOutline />
                  </div>
                  <h2 className="text-base font-semibold text-gray-800">
                    Data Pribadi
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={bukaEdit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-100 active:scale-95">
                  <IoPencilOutline className="text-sm" />
                  Edit
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {nilaiPribadi.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-800 break-words">
                      {item.value || "-"}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Data SIMRS */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center text-xl shrink-0">
                    <BiServer />
                  </div>
                  <h2 className="text-base font-semibold text-gray-800">
                    Data SIMRS
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMappingSimrs(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-100 active:scale-95">
                  <IoPencilOutline className="text-sm" />
                  {simrsTermapping ? "Ubah" : "Atur"}
                </button>
              </div>

              {loadingSimrs ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 space-y-2">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              ) : simrsTermapping && simrsUserId ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                        Status
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <BiCheckCircle />
                        TerMapping
                      </span>
                    </div>
                    <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                        ID Akun SIMRS
                      </p>
                      <p className="mt-1 text-sm font-semibold text-gray-800 break-all">
                        {simrsUserId}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-gray-500">
                      Akun absensi terhubung dengan SIMRS.
                    </p>
                    <button
                      type="button"
                      disabled={testingSimrs}
                      onClick={handleTesSimrs}
                      className="shrink-0 cursor-pointer rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-100 disabled:opacity-60 active:scale-95">
                      {testingSimrs ? "Memeriksa..." : "Tes Koneksi"}
                    </button>
                  </div>

                  {hasilTesSimrs && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                        hasilTesSimrs.tipe === "ok"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : hasilTesSimrs.tipe === "warn"
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-red-200 bg-red-50 text-red-700"
                      }`}>
                      {hasilTesSimrs.teks}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Belum di Mapping
                  </span>
                  <p className="mt-1.5 text-xs text-amber-900/80 leading-snug">
                    Akun SIMRS Anda belum terhubung. Klik <strong>Atur</strong>{" "}
                    untuk menghubungkan ID SIMRS.
                  </p>
                </div>
              )}
            </div>

            {/* Struktur & Pekerjaan */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl shrink-0">
                  <IoBusinessOutline />
                </div>
                <h2 className="text-base font-semibold text-gray-800">
                  Struktur & Pekerjaan
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {nilaiStruktur.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-800 break-words">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      <MappingSimrsModal
        key={showMappingSimrs ? "profile-mapping-open" : "profile-mapping-closed"}
        isOpen={showMappingSimrs}
        onClose={() => setShowMappingSimrs(false)}
        onSaved={(savedId) => {
          setSimrsTermapping(true);
          setSimrsUserId(savedId);
          setHasilTesSimrs(null);
        }}
      />
    </>
  );
}
