import { useEffect, useState } from 'react';
import AppShell from '../components/layout/AppShell.jsx';
import { CheckCircleIcon } from '../components/common/Icons.jsx';
import {
  countDurationDays,
  getTodayIso,
  loadAttendanceRecords,
  loadEmployees,
  loadLeaveRequests,
  loadOnboardingTasks,
  saveAttendanceRecords,
  saveEmployees,
  saveLeaveRequests,
  saveOnboardingTasks,
} from '../services/attendanceService.js';
import DashboardPage from '../features/dashboard/DashboardPage.jsx';
import EmployeePage from '../features/employees/EmployeePage.jsx';
import ApprovalsPage from '../features/approvals/ApprovalsPage.jsx';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [employees, setEmployees] = useState(() => loadEmployees());
  const [attendanceRecords, setAttendanceRecords] = useState(() => loadAttendanceRecords());
  const [requests, setRequests] = useState(() => loadLeaveRequests());
  const [onboardingTasks, setOnboardingTasks] = useState(() => loadOnboardingTasks());
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    saveEmployees(employees);
  }, [employees]);

  useEffect(() => {
    saveAttendanceRecords(attendanceRecords);
  }, [attendanceRecords]);

  useEffect(() => {
    saveLeaveRequests(requests);
  }, [requests]);

  useEffect(() => {
    saveOnboardingTasks(onboardingTasks);
  }, [onboardingTasks]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 3600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  const handleSaveEmployee = (employeeData) => {
    setEmployees((prev) => {
      const exists = prev.some((emp) => emp.id === employeeData.id);
      if (exists) {
        return prev.map((emp) => (emp.id === employeeData.id ? employeeData : emp));
      }
      return [...prev, employeeData];
    });
    const isEdit = employees.some((emp) => emp.id === employeeData.id);
    showToast(
      isEdit
        ? `Profil ${employeeData.name} berhasil diperbarui.`
        : `Karyawan ${employeeData.name} berhasil ditambahkan.`
    );
  };

  const handleSaveAttendance = (record) => {
    setAttendanceRecords((prev) => {
      const filtered = prev.filter(
        (item) => !(item.employeeId === record.employeeId && item.date === record.date)
      );
      return [record, ...filtered];
    });
    showToast(`Absensi ${record.employeeName} (${record.status}) berhasil dicatat.`);
  };

  const handleToggleOnboardingTask = (taskId) => {
    setOnboardingTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task))
    );
  };

  const handleAddOnboardingTask = (label) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    setOnboardingTasks((prev) => [
      ...prev,
      { id: `ob-${Date.now()}`, label: trimmed, done: false },
    ]);
  };

  const handleCreateLeaveRequest = (payload) => {
    const newRequest = {
      id: `req-${Date.now()}`,
      ...payload,
      status: 'Menunggu',
      submittedAt: getTodayIso(),
      decisionNote: '',
    };
    setRequests((prev) => [newRequest, ...prev]);
    showToast(`Pengajuan ${payload.type} untuk ${payload.employeeName} dikirim (Status: Menunggu).`);
  };

  const handleApprovalDecision = (requestId, nextStatus, decisionNote) => {
    const targetRequest = requests.find((req) => req.id === requestId);
    setRequests((prev) =>
      prev.map((req) =>
        req.id === requestId ? { ...req, status: nextStatus, decisionNote } : req
      )
    );

    if (
      targetRequest &&
      targetRequest.status === 'Menunggu' &&
      nextStatus === 'Disetujui' &&
      targetRequest.type === 'Cuti'
    ) {
      const days = countDurationDays(targetRequest.startDate, targetRequest.endDate);
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === targetRequest.employeeId
            ? { ...emp, usedLeave: (Number(emp.usedLeave) || 0) + days }
            : emp
        )
      );
    }

    showToast(`Pengajuan diperbarui menjadi ${nextStatus}.`);
  };

  const pendingCount = requests.filter((r) => r.status === 'Menunggu').length;

  return (
    <AppShell activePage={activePage} onNavigate={setActivePage} pendingCount={pendingCount}>
      <div className="page-transition" key={activePage}>
        {activePage === 'dashboard' && (
          <DashboardPage
            employees={employees}
            attendanceRecords={attendanceRecords}
            requests={requests}
            onSaveAttendance={handleSaveAttendance}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'employees' && (
          <EmployeePage
            employees={employees}
            attendanceRecords={attendanceRecords}
            requests={requests}
            onSaveEmployee={handleSaveEmployee}
            onSaveAttendance={handleSaveAttendance}
            onSubmitRequest={handleCreateLeaveRequest}
          />
        )}

        {activePage === 'approvals' && (
          <ApprovalsPage
            requests={requests}
            onDecision={handleApprovalDecision}
            onSaveEmployee={handleSaveEmployee}
          />
        )}
      </div>

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircleIcon />
          <span>{toastMessage}</span>
        </div>
      )}
    </AppShell>
  );
}
