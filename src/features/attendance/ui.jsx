export function Card({ title, subtitle, children }) {
  return (
    <article className="card">
      <div className="card-header">
        <div>
          <h3>{title}</h3>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </article>
  );
}

export function Field({ label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function SelectField({ label, value, onChange, options }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StatCard({ label, value, note }) {
  return (
    <article className="stat-card">
      <p className="eyebrow">{label}</p>
      <strong>{value}</strong>
      <span>{note}</span>
    </article>
  );
}

export function Highlight({ label, value }) {
  return (
    <div className="highlight">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function Feature({ title, text }) {
  return (
    <div className="feature">
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

export function DataTable({ columns, rows, rowRenderer }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <tr key={row.id}>{rowRenderer(row)}</tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="empty-state">
                No hay registros para mostrar.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function WeeklyTrend({ attendance, currentUser, courses }) {
  const visibleCourseIds =
    currentUser.role === 'professor'
      ? courses.filter((course) => course.professorId === currentUser.id).map((course) => course.id)
      : null;

  const days = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(Date.now() - (6 - index) * 86400000);
    const key = date.toISOString().slice(0, 10);
    const records = attendance.filter((record) => {
      if (currentUser.role === 'student') {
        return record.studentId === currentUser.id && record.date === key;
      }

      if (currentUser.role === 'professor') {
        return record.date === key && visibleCourseIds.includes(record.courseId);
      }

      return record.date === key;
    });

    const presentCount = records.filter((record) => record.status === 'present').length;
    const total = records.length || 1;

    return {
      label: date.toLocaleDateString('es-CO', { weekday: 'short' }),
      value: Math.round((presentCount / total) * 100),
    };
  });

  return (
    <div className="trend-bars">
      {days.map((day) => (
        <div key={day.label} className="trend-item">
          <span>{day.label}</span>
          <div className="trend-track">
            <div className="trend-fill" style={{ width: `${day.value}%` }} />
          </div>
          <strong>{day.value}%</strong>
        </div>
      ))}
    </div>
  );
}

export function Toast({ type, text }) {
  return <div className={`toast ${type}`}>{text}</div>;
}
