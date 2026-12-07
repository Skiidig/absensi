export const DEFAULT_OFFICE = {
  id: 'canggu',
  name: 'Kantor Canggu',
};

export const OFFICE_MAP = {
  canggu: 'Kantor Canggu',
};

export function resolveOfficeFromLocation(search = typeof window !== 'undefined' ? window.location.search : '') {
  try {
    const params = new URLSearchParams(search);
    const raw = (params.get('kantor') || params.get('office') || '').trim();
    if (!raw) return DEFAULT_OFFICE.name;
    const mapped = OFFICE_MAP[raw.toLowerCase()];
    return mapped || raw;
  } catch {
    return DEFAULT_OFFICE.name;
  }
}

export const SHIFT_OPTIONS = [
  {
    id: 'pagi',
    label: 'Pagi (08.00–16.00)',
    startTime: '08:00',
    checkoutTime: '16:00', // Format HH:MM (24 jam)
  },
  {
    id: 'sore',
    label: 'Sore',
    startTime: null, // Belum ditentukan — lengkapi saat aturan shift ditetapkan
    checkoutTime: null,
  },
  {
    id: 'pagi-sore',
    label: 'Pagi dan Sore',
    startTime: null, // Belum ditentukan — lengkapi saat aturan shift ditetapkan
    checkoutTime: null,
  },
];

export function getShiftById(shiftId) {
  return SHIFT_OPTIONS.find((shift) => shift.id === shiftId) || null;
}

export function formatTimeHHMM(dateObj = new Date()) {
  const h = String(dateObj.getHours()).padStart(2, '0');
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getCheckoutAvailability(shiftId, nowDate = new Date()) {
  const shift = getShiftById(shiftId);
  if (!shift || shift.checkoutTime === null) {
    return {
      canCheckout: false,
      reason: 'schedule_pending',
      checkoutTime: null,
      message: 'Waktu check-out untuk shift ini belum ditentukan.',
    };
  }

  const [targetH, targetM] = shift.checkoutTime.split(':').map(Number);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const targetMinutes = targetH * 60 + targetM;

  if (nowMinutes >= targetMinutes) {
    return {
      canCheckout: true,
      reason: 'ready',
      checkoutTime: shift.checkoutTime,
      message: 'Waktu check-out telah tiba. Silakan tekan tombol Check-out.',
    };
  }

  return {
    canCheckout: false,
    reason: 'locked_until_time',
    checkoutTime: shift.checkoutTime,
    message: `Tombol Check-out terkunci sampai pukul ${shift.checkoutTime.replace(':', '.')}.`,
  };
}
