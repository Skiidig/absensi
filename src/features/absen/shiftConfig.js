export const OFFICE_LIST = [
  { id: 'tanah-lot-1', name: 'Tanah Lot 1' },
  { id: 'tanah-lot-2', name: 'Tanah Lot 2' },
  { id: 'sanur', name: 'Sanur' },
  { id: 'tanjung-benoa', name: 'Tanjung Benoa' },
  { id: 'ks-square', name: 'KS Square' },
  { id: 'semat', name: 'Semat' },
];

export const OFFICE_SHIFTS_BY_OFFICE = {
  'tanah-lot-1': [
    { id: 'pagi', code: 'pagi', label: 'Pagi (08.00–16.00)', startTime: '08:00', checkoutTime: '16:00' },
    { id: 'sore', code: 'sore', label: 'Sore (11.00–19.00)', startTime: '11:00', checkoutTime: '19:00' },
  ],
  'tanah-lot-2': [
    { id: 'sore', code: 'sore', label: 'Sore (11.00–16.00)', startTime: '11:00', checkoutTime: '16:00' },
  ],
  sanur: [
    { id: 'pagi', code: 'pagi', label: 'Pagi (07.00–15.00)', startTime: '07:00', checkoutTime: '15:00' },
  ],
  'tanjung-benoa': [
    { id: 'pagi', code: 'pagi', label: 'Pagi (08.00–16.00)', startTime: '08:00', checkoutTime: '16:00' },
    { id: 'sore', code: 'sore', label: 'Sore (15.00–23.00)', startTime: '15:00', checkoutTime: '23:00' },
    {
      id: 'pagi-sore',
      code: 'pagi-sore',
      label: 'Pagi dan Sore (08.00–23.00)',
      startTime: '08:00',
      checkoutTime: '23:00',
    },
  ],
  'ks-square': [
    { id: 'pagi', code: 'pagi', label: 'Pagi (08.00–16.00)', startTime: '08:00', checkoutTime: '16:00' },
    { id: 'sore', code: 'sore', label: 'Sore (15.00–22.00)', startTime: '15:00', checkoutTime: '22:00' },
    {
      id: 'pagi-sore',
      code: 'pagi-sore',
      label: 'Pagi dan Sore (08.00–22.00)',
      startTime: '08:00',
      checkoutTime: '22:00',
    },
  ],
  semat: [
    { id: 'pagi', code: 'pagi', label: 'Pagi (08.00–16.00)', startTime: '08:00', checkoutTime: '16:00' },
    { id: 'mid', code: 'mid', label: 'Mid (10.00–18.00)', startTime: '10:00', checkoutTime: '18:00' },
    { id: 'sore', code: 'sore', label: 'Sore (15.00–22.00)', startTime: '15:00', checkoutTime: '22:00' },
    {
      id: 'pagi-sore',
      code: 'pagi-sore',
      label: 'Pagi dan Sore (08.00–22.00)',
      startTime: '08:00',
      checkoutTime: '22:00',
    },
  ],
};

function normalizeOfficeToken(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

export function resolveOfficeFromLocation(
  search = typeof window !== 'undefined' ? window.location.search : '',
  offices = OFFICE_LIST
) {
  try {
    const params = new URLSearchParams(search);
    const raw = (params.get('kantor') || params.get('office') || '').trim();
    if (!raw) return null;

    const targetToken = normalizeOfficeToken(raw);
    const list = Array.isArray(offices) && offices.length > 0 ? offices : OFFICE_LIST;
    return (
      list.find(
        (office) =>
          normalizeOfficeToken(office.id) === targetToken ||
          normalizeOfficeToken(office.name) === targetToken
      ) || null
    );
  } catch {
    return null;
  }
}

export function getShiftsForOffice(officeId, dbShifts = []) {
  if (!officeId) return [];
  const matchingDbShifts = Array.isArray(dbShifts)
    ? dbShifts.filter((shift) => shift.officeId === officeId)
    : [];

  if (matchingDbShifts.length > 0) {
    return matchingDbShifts.map((shift) => ({
      id: shift.shiftCode,
      code: shift.shiftCode,
      label: shift.label,
      startTime: String(shift.startTime || '').slice(0, 5),
      checkoutTime: String(shift.endTime || '').slice(0, 5),
    }));
  }

  return OFFICE_SHIFTS_BY_OFFICE[officeId] || [];
}

export function getShiftByCode(officeId, shiftCode, dbShifts = []) {
  if (!officeId || !shiftCode) return null;
  const shifts = getShiftsForOffice(officeId, dbShifts);
  return shifts.find((shift) => shift.id === shiftCode || shift.code === shiftCode) || null;
}

export function formatTimeHHMM(dateObj = new Date()) {
  const h = String(dateObj.getHours()).padStart(2, '0');
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getCheckoutAvailability(shiftOrCode, nowDate = new Date(), officeId = null, dbShifts = []) {
  const shift =
    shiftOrCode && typeof shiftOrCode === 'object'
      ? shiftOrCode
      : getShiftByCode(officeId, shiftOrCode, dbShifts);

  if (!shift || !shift.checkoutTime) {
    return {
      canCheckout: false,
      reason: 'schedule_pending',
      checkoutTime: null,
      message: 'Jadwal check-out untuk shift ini tidak tersedia.',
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
