import { useState } from 'react';
import { HELP_PROMPTS } from '../../data/mockData.js';
import { CheckCircleIcon, SparkleIcon } from '../../components/common/Icons.jsx';

export default function PeopleGuide({ tasks, onToggleTask, onAddTask }) {
  const [selectedPromptId, setSelectedPromptId] = useState(HELP_PROMPTS[0].id);
  const [newTaskLabel, setNewTaskLabel] = useState('');

  const completedCount = tasks.filter((t) => t.done).length;
  const percent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const activePrompt =
    HELP_PROMPTS.find((item) => item.id === selectedPromptId) || HELP_PROMPTS[0];

  const handleAddSubmit = (event) => {
    event.preventDefault();
    if (!newTaskLabel.trim()) return;
    onAddTask(newTaskLabel);
    setNewTaskLabel('');
  };

  return (
    <section className="panel guide-card" aria-label="Panduan Karyawan">
      <div className="guide-badge-row">
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Panduan Karyawan</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Progres onboarding &amp; panduan penggunaan lokal
          </p>
        </div>
        <span className="draft-tag">Lokal Browser</span>
      </div>

      <div className="progress-block">
        <div className="progress-head">
          <span>Progres Onboarding</span>
          <span>
            {completedCount}/{tasks.length} selesai ({percent}%)
          </span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>

        {tasks.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '10px' }}>
            Belum ada tugas onboarding.
          </p>
        ) : (
          <div className="checklist">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                className={`checklist-item ${task.done ? 'done' : ''}`}
                onClick={() => onToggleTask(task.id)}
                aria-pressed={task.done}
              >
                <CheckCircleIcon />
                <span>{task.label}</span>
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleAddSubmit}
          style={{ display: 'flex', gap: '8px', marginTop: '10px' }}
        >
          <input
            type="text"
            className="input-control"
            style={{ flex: 1 }}
            aria-label="Tambah tugas onboarding"
            placeholder="Tambah tugas onboarding baru..."
            value={newTaskLabel}
            onChange={(e) => setNewTaskLabel(e.target.value)}
          />
          <button type="submit" className="btn btn-sm">
            Tambah
          </button>
        </form>
      </div>

      <div className="ai-box">
        <div className="ai-box-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <SparkleIcon />
            Panduan Cepat HR
          </span>
          <span className="draft-tag">Offline</span>
        </div>
        <div className="ai-prompts">
          {HELP_PROMPTS.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              className="ai-chip"
              onClick={() => setSelectedPromptId(prompt.id)}
              aria-pressed={selectedPromptId === prompt.id}
            >
              {prompt.question}
            </button>
          ))}
        </div>
        <div className="ai-answer">
          <strong>{activePrompt.question}</strong>
          <p style={{ marginTop: '4px', color: 'var(--text-secondary)' }}>{activePrompt.answer}</p>
          <p style={{ marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
            Catatan: Seluruh data disimpan lokal di browser ini dan belum tersinkron ke
            pengguna atau perangkat lain.
          </p>
        </div>
      </div>
    </section>
  );
}
