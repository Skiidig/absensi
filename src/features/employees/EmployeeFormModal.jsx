import { useState } from 'react';
import Modal from '../../components/common/Modal.jsx';
import { getInitials } from '../../services/attendanceService.js';

const WEEKDAY_OPTIONS = [
  { value: 1, label: 'Sen' },
  { value: 2, label: 'Sel' },
  { value: 3, label: 'Rab' },
  { value: 4, label: 'Kam' },
  { value: 5, label: 'Jum' },
  { value: 6, label: 'Sab' },
  { value: 0, label: 'Min' },
];

export default function EmployeeFormModal({
  isOpen,
  onClose,
  employee = null,
  onSaveEmployee,
}) {
  const isEditing = Boolean(employee);

  const [name, setName] = useState(employee?.name || '');
  const [role, setRole] = useState(employee?.role || '');
  const [division, setDivision] = useState(employee?.division || '');
  const [email, setEmail] = useState(employee?.email || '');
  const [phone, setPhone] = useState(employee?.phone || '');
  const [workSchedule, setWorkSchedule] = useState(
    employee?.workSchedule || 'Sen–Jum, 08:30–17:30'
  );
  const [offWeekdays, setOffWeekdays] = useState(
    Array.isArray(employee?.offWeekdays) ? employee.offWeekdays : [0, 6]
  );
  const [leaveQuota, setLeaveQuota] = useState(
    employee ? String(employee.leaveQuota ?? 0) : '0'
  );
  const [usedLeave, setUsedLeave] = useState(
    employee ? String(employee.usedLeave ?? 0) : '0'
  );
  const [errors, setErrors] = useState({});

  const toggleOffDay = (dayIndex) => {
    setOffWeekdays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex]
    );
  };

  const validate = () => {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Nama lengkap wajib diisi.';
    if (!role.trim()) nextErrors.role = 'Jabatan wajib diisi.';
    if (!division.trim()) nextErrors.division = 'Divisi wajib diisi.';
    if (!workSchedule.trim()) nextErrors.workSchedule = 'Jadwal kerja wajib diisi.';

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Format email tidak valid.';
    }

    const parsedQuota = Number(leaveQuota);
    if (leaveQuota === '' || Number.isNaN(parsedQuota) || parsedQuota < 0) {
      nextErrors.leaveQuota = 'Jatah cuti harus berupa angka 0 atau lebih.';
    }

    const parsedUsed = Number(usedLeave);
    if (usedLeave === '' || Number.isNaN(parsedUsed) || parsedUsed < 0) {
      nextErrors.usedLeave = 'Cuti terpakai harus berupa angka 0 atau lebih.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const trimmedName = name.trim();
    onSaveEmployee({
      id: employee?.id || `emp-${Date.now()}`,
      name: trimmedName,
      initials: getInitials(trimmedName),
      role: role.trim(),
      division: division.trim(),
      email: email.trim(),
      phone: phone.trim(),
      workSchedule: workSchedule.trim(),
      offWeekdays,
      leaveQuota: Math.max(0, Number(leaveQuota) || 0),
      usedLeave: Math.max(0, Number(usedLeave) || 0),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Profil Karyawan' : 'Tambah Karyawan'}
      subtitle={
        isEditing
          ? 'Perbarui data profil, jadwal kerja, dan kuota cuti karyawan.'
          : 'Masukkan data karyawan baru. Sisa cuti awal bernilai 0 hingga kuota diisi.'
      }
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="employee-form" className="btn btn-primary">
            {isEditing ? 'Simpan Perubahan' : 'Simpan Karyawan'}
          </button>
        </>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="emp-name">Nama Lengkap *</label>
          <input
            id="emp-name"
            type="text"
            placeholder="Contoh: Budi Santoso"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((prev) => ({ ...prev, name: undefined }));
            }}
          />
          {errors.name && <div className="field-error">{errors.name}</div>}
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="emp-role">Jabatan *</label>
            <input
              id="emp-role"
              type="text"
              placeholder="Contoh: Staf Operasional"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setErrors((prev) => ({ ...prev, role: undefined }));
              }}
            />
            {errors.role && <div className="field-error">{errors.role}</div>}
          </div>

          <div className="form-field">
            <label htmlFor="emp-division">Divisi *</label>
            <input
              id="emp-division"
              type="text"
              placeholder="Contoh: Operasional"
              value={division}
              onChange={(e) => {
                setDivision(e.target.value);
                setErrors((prev) => ({ ...prev, division: undefined }));
              }}
            />
            {errors.division && <div className="field-error">{errors.division}</div>}
          </div>
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="emp-email">Email</label>
            <input
              id="emp-email"
              type="email"
              placeholder="nama@perusahaan.id"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: undefined }));
              }}
            />
            {errors.email && <div className="field-error">{errors.email}</div>}
          </div>

          <div className="form-field">
            <label htmlFor="emp-phone">Telepon</label>
            <input
              id="emp-phone"
              type="text"
              placeholder="08xx-xxxx-xxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="emp-schedule">Jadwal Kerja Mingguan *</label>
          <input
            id="emp-schedule"
            type="text"
            placeholder="Sen–Jum, 08:30–17:30"
            value={workSchedule}
            onChange={(e) => {
              setWorkSchedule(e.target.value);
              setErrors((prev) => ({ ...prev, workSchedule: undefined }));
            }}
          />
          {errors.workSchedule && <div className="field-error">{errors.workSchedule}</div>}
        </div>

        <div className="form-field">
          <label>Hari Libur Mingguan (OFF)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {WEEKDAY_OPTIONS.map((day) => {
              const active = offWeekdays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                  onClick={() => toggleOffDay(day.value)}
                  aria-pressed={active}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="emp-leave-quota">Jatah Cuti Tahunan (hari)</label>
            <input
              id="emp-leave-quota"
              type="number"
              min="0"
              value={leaveQuota}
              onChange={(e) => {
                setLeaveQuota(e.target.value);
                setErrors((prev) => ({ ...prev, leaveQuota: undefined }));
              }}
            />
            {errors.leaveQuota && <div className="field-error">{errors.leaveQuota}</div>}
          </div>

          <div className="form-field">
            <label htmlFor="emp-used-leave">Cuti Terpakai (hari)</label>
            <input
              id="emp-used-leave"
              type="number"
              min="0"
              value={usedLeave}
              onChange={(e) => {
                setUsedLeave(e.target.value);
                setErrors((prev) => ({ ...prev, usedLeave: undefined }));
              }}
            />
            {errors.usedLeave && <div className="field-error">{errors.usedLeave}</div>}
          </div>
        </div>
      </form>
    </Modal>
  );
}
