export function GetCurrentDateString(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export function GetGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "Selamat Pagi";
  } else if (hour < 18) {
    return "Selamat Siang";
  } else {
    return "Selamat Malam";
  }
}

export type TomorrowShiftInfo = {
  kategori: string;
  jam_masuk?: string;
} | null;

export type RandomGreetingOptions = {
  tomorrowShift?: TomorrowShiftInfo;
  hasPulang?: boolean;
  seed?: number;
};

function formatWaktuShiftBesok(shift: {
  kategori: string;
  jam_masuk?: string;
}): string {
  const kat = shift.kategori.trim().toLowerCase();
  if (kat === "pagi" || kat === "siang" || kat === "sore" || kat === "malam") {
    return `besok ${kat}`;
  }
  return shift.jam_masuk ? `besok jam ${shift.jam_masuk}` : "besok";
}

export function GetRandomGreeting(options?: RandomGreetingOptions): string {
  const morningGreetings = [
    "Semangat pagi! Kehadiranmu bikin hari ini lebih berarti.",
    "Hari baru, semangat baru! Yuk kasih yang terbaik.",
    "Senang lihat kamu siap berkarya hari ini. Semangat!",
    "Awali pagi dengan senyum, energimu menular ke tim!",
    "Langkahmu pagi ini membawa kebaikan besar. Semangat ya!",
    "Siap berkarya lagi hari ini? Kamu pasti bisa!",
  ];

  const afternoonGreetings = [
    "Kamu hebat hari ini! Tetap semangat sampai tuntas ya.",
    "Dedikasimu luar biasa. Yuk lanjut semangat lagi!",
    "Peranmu di sini sangat berarti. Terus semangat ya!",
    "Tarik napas sebentar, lalu tuntaskan dengan keren!",
    "Kerja kerasmu selalu berdampak besar. Semangat terus!",
    "Sedikit lagi tuntas—tetap jaga energi positifmu ya!",
  ];

  const eveningGreetings = [
    "Kerja bagus hari ini! Besok balik dengan semangat baru ya.",
    "Terima kasih atas dedikasimu. Sampai ketemu lagi besok!",
    "Hari ini keren banget! Istirahat dulu, besok kita berkarya lagi.",
    "Kontribusimu luar biasa. Kami tunggu semangatmu besok ya!",
    "Usahamu hari ini sangat berarti. Selamat rehat, sampai besok!",
    "Hari ini tuntas dengan hebat! Besok siap lebih bersinar lagi.",
  ];

  const nightGreetings = [
    "Hebat banget hari ini! Istirahat ya, besok berkarya lagi.",
    "Terima kasih sudah berjuang hari ini. Sampai ketemu besok!",
    "Waktunya recharge! Besok balik dengan semangat baru ya.",
    "Kerja kerasmu luar biasa. Selamat istirahat, sampai besok!",
    "Tidur yang nyenyak ya, semangat baru menunggumu besok!",
    "Bangga dengan usahamu hari ini. Besok siap bersinar lagi!",
  ];

  const hour = new Date().getHours();
  const afterWork = Boolean(options?.hasPulang) || hour >= 15 || hour < 4;
  const seed = options?.seed;

  if (afterWork && options?.tomorrowShift) {
    const waktuBesok = formatWaktuShiftBesok(options.tomorrowShift);
    const tomorrowShiftGreetings = [
      `Terima kasih sudah berjuang hari ini. Sampai ketemu ${waktuBesok}, jangan telat yah..`,
      `Hebat banget hari ini! Istirahat ya, sampai ketemu ${waktuBesok}, jangan telat yah..`,
      `Kerja kerasmu luar biasa! Sampai ketemu ${waktuBesok}, semangat dan jangan telat yah..`,
      `Waktunya recharge! Sampai ketemu ${waktuBesok}, jangan lupa datang tepat waktu yah..`,
      `Bangga dengan usahamu hari ini! Sampai ketemu ${waktuBesok}, jangan telat yah..`,
      `Hari ini tuntas dengan keren! Sampai ketemu ${waktuBesok}, jangan telat yah..`,
    ];
    return pickItem(tomorrowShiftGreetings, seed);
  }

  if (afterWork && options?.tomorrowShift === null) {
    const dayOffGreetings = [
      "Terima kasih sudah berjuang hari ini! Selamat menikmati hari libur besok ya.",
      "Hebat banget hari ini! Besok libur, waktunya istirahat sepuasnya ya.",
      "Kerja kerasmu luar biasa! Nikmati libur besok, sampai ketemu di shift berikutnya.",
      "Hari ini tuntas dengan keren! Selamat rehat dan nikmati hari libur besok ya.",
    ];
    return pickItem(dayOffGreetings, seed);
  }

  if (hour >= 4 && hour < 11) {
    return pickItem(morningGreetings, seed);
  }

  if (hour >= 11 && hour < 15) {
    return pickItem(afternoonGreetings, seed);
  }

  if (hour >= 15 && hour < 18) {
    return pickItem(eveningGreetings, seed);
  }

  return pickItem(nightGreetings, seed);
}

function pickItem(items: string[], seed?: number): string {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return items[Math.abs(Math.floor(seed)) % items.length];
  }
  return items[Math.floor(Math.random() * items.length)];
}

export function GetCurrentTime(): string {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function GetTodayKey(): string {
  const d = new Date();
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tanggal = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${tanggal}`;
}

export function GetTomorrowKey(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tanggal = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${tanggal}`;
}

export type WeekDay = {
  tanggal: string;
  hari: string;
  label: string;
};

export function GetWeekDays(): WeekDay[] {
  const days: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const tanggal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const hari = new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(
      d,
    );
    const label = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
    }).format(d);
    days.push({ tanggal, hari, label });
  }
  return days;
}

export type ShiftLintas = {
  jam_masuk: string;
  jam_pulang: string;
  kategori?: string;
  lintas_hari?: boolean;
};

/**
 * Shift lintas hari (pulang keesokan hari). Pakai flag backend bila ada,
 * kalau tidak deteksi dari jam (jam_pulang <= jam_masuk) atau kategori Malam.
 */
export function isShiftLintasHari(
  shift: ShiftLintas | null | undefined,
): boolean {
  if (!shift) return false;
  return (
    shift.lintas_hari === true ||
    shift.jam_pulang <= shift.jam_masuk ||
    shift.kategori === "Malam"
  );
}

const GRACE_LINTAS_JAM = 4; //batas lupa untuk shift yang lintas hari 4 jam setelah jam pulang

export function isSesiTerlupakan(
  openSession: {
    tanggal: string;
    jam_masuk: string;
  } | null,
  shift: ShiftLintas | null | undefined,
  todayKey: string = GetTodayKey(),
): boolean {
  if (!openSession) return false;
  if (openSession.tanggal >= todayKey) return false; // sesi hari ini -> pulang manual tetap boleh
  if (!shift) return false; // tanpa info shift (sesi tanggal itu) -> jangan kunci tombol pulang

  const expected = new Date(`${openSession.tanggal}T${shift.jam_pulang}:00`);
  if (isShiftLintasHari(shift)) {
    expected.setDate(expected.getDate() + 1); // berakhir keesokan hari
    expected.setHours(expected.getHours() + GRACE_LINTAS_JAM); // + grace 4 jam
  }

  return new Date().getTime() > expected.getTime();
}
