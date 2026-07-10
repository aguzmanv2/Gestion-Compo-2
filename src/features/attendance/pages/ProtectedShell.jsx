import { Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import {
  calculateStudentStats,
  countStudentsInCourse,
  formatDate,
  formatPercent,
  getCourseById,
  getUserById,
  roleLabels,
} from '../domain';
import {
  Card,
  DataTable,
  Field,
  Highlight,
  SelectField,
  StatCard,
  WeeklyTrend,
  Toast,
} from '../ui';
import { roleOptions, emptyDrafts } from '../domain';

const sectionTitles = {
  dashboard: {
    admin: 'Dashboard administrativo',
    professor: 'Panel del profesor',
    student: 'Panel del estudiante',
  },
  users: { admin: 'Gestión de usuarios' },
  courses: { admin: 'Gestión de cursos' },
  attendance: {
    admin: 'Control de asistencias',
    professor: 'Registro de asistencia',
  },
  history: {
    professor: 'Historial de cursos',
    student: 'Mi historial',
  },
  reports: {
    admin: 'Reportes generales',
    professor: 'Reportes por curso',
    student: 'Mi porcentaje de asistencia',
  },
};

export function ProtectedShell(app) {
  const { section: routeSection } = useParams();
  const navigate = useNavigate();
  const visibleSection = routeSection || 'dashboard';
  const title = sectionTitles[visibleSection]?.[app.currentRole] ?? 'Panel';

  const allowedSections = {
    admin: new Set(['dashboard', 'users', 'courses', 'attendance', 'history', 'reports']),
    professor: new Set(['dashboard', 'attendance', 'history', 'reports']),
    student: new Set(['dashboard', 'history', 'reports']),
  }[app.currentRole];

  if (!allowedSections.has(visibleSection)) {
    return <Navigate to="/app/dashboard" replace />;
  }

  const navItems = {
    admin: [
      { to: '/app/dashboard', label: 'Dashboard' },
      { to: '/app/users', label: 'Usuarios' },
      { to: '/app/courses', label: 'Cursos' },
      { to: '/app/attendance', label: 'Asistencias' },
      { to: '/app/reports', label: 'Reportes' },
    ],
    professor: [
      { to: '/app/dashboard', label: 'Dashboard' },
      { to: '/app/attendance', label: 'Tomar asistencia' },
      { to: '/app/history', label: 'Historial' },
      { to: '/app/reports', label: 'Reportes' },
    ],
    student: [
      { to: '/app/dashboard', label: 'Dashboard' },
      { to: '/app/history', label: 'Mi historial' },
      { to: '/app/reports', label: 'Mi porcentaje' },
    ],
  }[app.currentRole];

  const currentUser = app.currentUser;
  const currentRole = app.currentRole;

  const handleLogout = () => {
    app.signOut();
    navigate('/login', { replace: true });
  };

  const renderDashboard = () => {
    const highlights =
      currentRole === 'admin'
        ? [
            { label: 'Profesores', value: app.users.filter((user) => user.role === 'professor').length },
            { label: 'Estudiantes', value: app.users.filter((user) => user.role === 'student').length },
            { label: 'Cursos', value: app.courses.length },
            { label: 'Registros', value: app.attendance.length },
          ]
        : currentRole === 'professor'
          ? [
              { label: 'Cursos', value: app.professorCourses.length },
              { label: 'Lectura', value: 'Historial' },
              { label: 'Edición', value: 'Admin' },
              { label: 'Estado', value: 'Activa' },
            ]
          : [
              { label: 'Cursos', value: app.courseReportRows.length },
              { label: 'Historial', value: 'Disponible' },
              { label: 'CSV', value: 'Exportar' },
              { label: 'Rango', value: 'Visual' },
            ];

    return (
      <section className="grid dashboard-grid">
        <Card title="Panorama general" subtitle="Resumen rápido de la sesión">
          <div className="stack">
            <p className="lead">
              {currentRole === 'admin'
                ? 'Administra usuarios, cursos, matrículas y registros con control total.'
                : currentRole === 'professor'
                  ? 'Registra asistencia con checkboxes por defecto en presente y revisa el historial.'
                  : 'Consulta tu rendimiento y revisa tu historial de asistencia.'}
            </p>
            <div className="mini-grid">
              {highlights.map((item) => (
                <Highlight key={item.label} {...item} />
              ))}
            </div>
          </div>
        </Card>

        <Card title="Tendencia semanal" subtitle="Últimos 7 días">
          <WeeklyTrend attendance={app.attendance} currentUser={currentUser} courses={app.courses} />
        </Card>
      </section>
    );
  };

  const renderUsers = () => {
    if (currentRole !== 'admin') {
      return <Card title="Acceso restringido" subtitle="Solo el administrador puede ver esta sección" />;
    }

    const filteredUsers = app.users
      .filter((user) => user.role !== 'admin')
      .filter((user) => {
        const matchSearch =
          user.name.toLowerCase().includes(app.searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(app.searchTerm.toLowerCase());
        const matchRole = app.roleFilter === 'all' || user.role === app.roleFilter;
        return matchSearch && matchRole;
      });

    return (
      <section className="panel-grid two-col">
        <Card title={app.selectedUserId ? 'Editar usuario' : 'Nuevo usuario'} subtitle="Profesores y estudiantes">
          <div className="form-grid">
            <Field
              label="Nombre"
              value={app.drafts.userName}
              onChange={(value) => app.setDrafts((previous) => ({ ...previous, userName: value }))}
            />
            <Field
              label="Correo"
              type="email"
              value={app.drafts.userEmail}
              onChange={(value) => app.setDrafts((previous) => ({ ...previous, userEmail: value }))}
            />
            <Field
              label="Contraseña"
              type="password"
              value={app.drafts.userPassword}
              onChange={(value) => app.setDrafts((previous) => ({ ...previous, userPassword: value }))}
            />
            <SelectField
              label="Rol"
              value={app.drafts.userRole}
              options={roleOptions}
              onChange={(value) => app.setDrafts((previous) => ({ ...previous, userRole: value }))}
            />
          </div>

          <div className="button-row">
            <button type="button" className="button button-primary" onClick={app.saveUser}>
              {app.selectedUserId ? 'Guardar cambios' : 'Crear usuario'}
            </button>
            {app.selectedUserId && (
              <button
                type="button"
                className="button button-ghost"
                onClick={() => {
                  app.setSelectedUserId(null);
                  app.setDrafts(emptyDrafts);
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </Card>

        <Card title="Listado" subtitle="Filtra y administra cuentas">
          <div className="toolbar">
            <Field
              label="Buscar"
              placeholder="Nombre o correo"
              value={app.searchTerm}
              onChange={app.setSearchTerm}
            />
            <SelectField
              label="Rol"
              value={app.roleFilter}
              options={[
                { value: 'all', label: 'Todos' },
                ...roleOptions,
              ]}
              onChange={app.setRoleFilter}
            />
          </div>

          <DataTable
            columns={['Nombre', 'Correo', 'Rol', 'Estado', 'Acciones']}
            rows={filteredUsers}
            rowRenderer={(user) => (
              <>
                <td>
                  <strong>{user.name}</strong>
                  <p className="muted">{roleLabels[user.role]}</p>
                </td>
                <td>{user.email}</td>
                <td>
                  <span className="badge badge-soft">{roleLabels[user.role]}</span>
                </td>
                <td>
                  <span className={`badge ${user.active ? 'badge-success' : 'badge-danger'}`}>
                    {user.active ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td>
                  <div className="inline-actions">
                    <button type="button" className="button button-small" onClick={() => app.setSelectedUserId(user.id)}>
                      Editar
                    </button>
                    <button type="button" className="button button-small button-ghost" onClick={() => app.toggleUserActive(user.id)}>
                      {user.active ? 'Desactivar' : 'Activar'}
                    </button>
                    <button type="button" className="button button-small button-danger" onClick={() => app.deleteUser(user.id)}>
                      Eliminar
                    </button>
                  </div>
                </td>
              </>
            )}
          />
        </Card>
      </section>
    );
  };

  const renderCourses = () => {
    if (currentRole !== 'admin') {
      return <Card title="Acceso restringido" subtitle="Solo el administrador puede ver esta sección" />;
    }

    return (
      <section className="panel-grid two-col">
        <Card title={app.selectedCourseId ? 'Editar curso' : 'Nuevo curso'} subtitle="Asignación de profesor">
          <div className="form-grid">
            <Field
              label="Nombre del curso"
              value={app.drafts.courseName}
              onChange={(value) => app.setDrafts((previous) => ({ ...previous, courseName: value }))}
            />
            <SelectField
              label="Profesor"
              value={app.drafts.courseProfessorId}
              options={[
                { value: '', label: 'Sin asignar' },
                ...app.users.filter((user) => user.role === 'professor').map((user) => ({ value: user.id, label: user.name })),
              ]}
              onChange={(value) => app.setDrafts((previous) => ({ ...previous, courseProfessorId: value }))}
            />
          </div>

          <div className="button-row">
            <button type="button" className="button button-primary" onClick={app.saveCourse}>
              {app.selectedCourseId ? 'Guardar cambios' : 'Crear curso'}
            </button>
            {app.selectedCourseId && (
              <button
                type="button"
                className="button button-ghost"
                onClick={() => {
                  app.setSelectedCourseId(null);
                  app.setDrafts(emptyDrafts);
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </Card>

        <Card title="Cursos y matrículas" subtitle="Edita, elimina y asigna estudiantes">
          <div className="stack">
            {app.courses.map((course) => (
              <div key={course.id} className="course-card">
                <div className="course-head">
                  <div>
                    <h3>{course.name}</h3>
                    <p className="muted">Profesor: {getUserById(app.users, course.professorId)?.name || 'Sin asignar'}</p>
                  </div>
                  <span className="badge badge-soft">{countStudentsInCourse(course.id, app.enrollments)} estudiantes</span>
                </div>

                <div className="inline-actions">
                  <button type="button" className="button button-small" onClick={() => app.setSelectedCourseId(course.id)}>
                    Editar
                  </button>
                  <button type="button" className="button button-small button-danger" onClick={() => app.deleteCourse(course.id)}>
                    Eliminar
                  </button>
                </div>

                <div className="enrollment-box">
                  <p className="section-label">Asignar estudiantes</p>
                  <div className="chips-grid">
                    {app.users
                      .filter((user) => user.role === 'student')
                      .map((student) => {
                        const enrolled = app.enrollments.some(
                          (enrollment) => enrollment.courseId === course.id && enrollment.studentId === student.id,
                        );

                        return (
                          <label key={student.id} className={`chip-select ${enrolled ? 'selected' : ''}`}>
                            <input
                              type="checkbox"
                              checked={enrolled}
                              onChange={(event) => {
                                const ids = app.enrollments
                                  .filter((enrollment) => enrollment.courseId === course.id)
                                  .map((enrollment) => enrollment.studentId);
                                const next = event.target.checked ? [...ids, student.id] : ids.filter((id) => id !== student.id);
                                app.saveEnrollments(course.id, next);
                              }}
                            />
                            <span>{student.name}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>
    );
  };

  const renderAttendance = () => {
    const accessibleCourses =
      currentRole === 'admin' ? app.courses : app.courses.filter((course) => course.professorId === currentUser.id);
    const roster = app.selectedCourseForAttendance
      ? app.users.filter((user) => {
          const studentIds = app.enrollments
            .filter((enrollment) => enrollment.courseId === app.selectedCourseForAttendance)
            .map((enrollment) => enrollment.studentId);
          return user.role === 'student' && studentIds.includes(user.id);
        })
      : [];

    const canEditAttendance = currentRole === 'admin' || currentRole === 'professor';

    return (
      <section className="panel-grid">
        {canEditAttendance && (
          <Card title="Registrar asistencia" subtitle="Checkbox marcado por defecto = presente">
            <div className="form-grid attendance-grid">
              <SelectField
                label="Curso"
                value={app.selectedCourseForAttendance}
                options={accessibleCourses.map((course) => ({ value: course.id, label: course.name }))}
                onChange={app.setSelectedCourseForAttendance}
              />
              <Field
                label="Fecha"
                type="date"
                value={app.attendanceDate}
                onChange={app.setAttendanceDate}
              />
            </div>

            <div className="attendance-roster">
              {roster.length ? (
                roster.map((student) => (
                  <label key={student.id} className="attendance-row">
                    <span>
                      <strong>{student.name}</strong>
                      <small>{student.email}</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={app.attendanceDraft[student.id] !== false}
                      onChange={() => app.setAttendanceDraft((previous) => ({ ...previous, [student.id]: !previous[student.id] }))}
                    />
                  </label>
                ))
              ) : (
                <p className="muted">No hay estudiantes matriculados en el curso seleccionado.</p>
              )}
            </div>

            <div className="button-row">
              <button type="button" className="button button-primary" onClick={app.saveAttendance}>
                Guardar asistencia
              </button>
            </div>

            <p className="helper-text">
              Solo se manejan dos estados: presente y ausente. El profesor no edita registros ya guardados.
            </p>
          </Card>
        )}

        <Card
          title={currentRole === 'admin' ? 'Asistencias registradas' : 'Historial de asistencia'}
          subtitle="Filtra por curso y rango de fechas"
        >
          <div className="toolbar">
            <SelectField
              label="Curso"
              value={app.selectedHistoryCourseId}
              options={[
                { value: 'all', label: 'Todos los cursos' },
                ...accessibleCourses.map((course) => ({ value: course.id, label: course.name })),
              ]}
              onChange={app.setSelectedHistoryCourseId}
            />
            <Field
              label="Desde"
              type="date"
              value={app.historyRange.from}
              onChange={(value) => app.setHistoryRange((previous) => ({ ...previous, from: value }))}
            />
            <Field
              label="Hasta"
              type="date"
              value={app.historyRange.to}
              onChange={(value) => app.setHistoryRange((previous) => ({ ...previous, to: value }))}
            />
          </div>

          <DataTable
            columns={currentRole === 'admin' ? ['Fecha', 'Curso', 'Estudiante', 'Estado', 'Editar'] : ['Fecha', 'Curso', 'Estudiante', 'Estado']}
            rows={app.filteredAttendance}
            rowRenderer={(record) => {
              const course = getCourseById(app.courses, record.courseId);
              const student = getUserById(app.users, record.studentId);
              return (
                <>
                  <td>{formatDate(record.date)}</td>
                  <td>{course?.name || 'Curso eliminado'}</td>
                  <td>{student?.name || 'Estudiante eliminado'}</td>
                  <td>
                    <span className={`badge ${record.status === 'present' ? 'badge-success' : 'badge-danger'}`}>
                      {record.status === 'present' ? 'Presente' : 'Ausente'}
                    </span>
                  </td>
                  {currentRole === 'admin' && (
                    <td>
                      <select
                        className="inline-select"
                        value={record.status}
                        onChange={(event) => app.updateAttendanceRecord(record.id, event.target.value)}
                      >
                        <option value="present">Presente</option>
                        <option value="absent">Ausente</option>
                      </select>
                    </td>
                  )}
                </>
              );
            }}
          />
        </Card>
      </section>
    );
  };

  const renderHistory = () => (
    <Card
      title={currentRole === 'student' ? 'Mi historial' : 'Historial de mis cursos'}
      subtitle="Consulta de solo lectura"
    >
      <div className="toolbar">
        <SelectField
          label="Curso"
          value={app.selectedHistoryCourseId}
          options={[
            { value: 'all', label: 'Todos los cursos' },
            ...accessibleCoursesForHistory(app, currentRole, currentUser).map((course) => ({
              value: course.id,
              label: course.name,
            })),
          ]}
          onChange={app.setSelectedHistoryCourseId}
        />
        <Field
          label="Desde"
          type="date"
          value={app.historyRange.from}
          onChange={(value) => app.setHistoryRange((previous) => ({ ...previous, from: value }))}
        />
        <Field
          label="Hasta"
          type="date"
          value={app.historyRange.to}
          onChange={(value) => app.setHistoryRange((previous) => ({ ...previous, to: value }))}
        />
      </div>

      <DataTable
        columns={['Fecha', 'Curso', 'Estado']}
        rows={app.filteredAttendance}
        rowRenderer={(record) => {
          const course = getCourseById(app.courses, record.courseId);
          return (
            <>
              <td>{formatDate(record.date)}</td>
              <td>{course?.name || 'Curso eliminado'}</td>
              <td>
                <span className={`badge ${record.status === 'present' ? 'badge-success' : 'badge-danger'}`}>
                  {record.status === 'present' ? 'Presente' : 'Ausente'}
                </span>
              </td>
            </>
          );
        }}
      />
    </Card>
  );

  const renderReports = () => {
    const personalStats =
      currentRole === 'student' ? calculateStudentStats(currentUser.id, app.attendance, app.enrollments) : null;

    return (
      <Card
        title={
          currentRole === 'student'
            ? 'Mi porcentaje de asistencia'
            : currentRole === 'professor'
              ? 'Reportes por curso'
              : 'Reportes generales'
        }
        subtitle="Porcentaje, ausencias y estado"
      >
        {personalStats && (
          <div className="report-hero">
            <div className={`report-ring ${personalStats.percentage >= 80 ? 'ok' : 'warn'}`}>
              <strong>{formatPercent(personalStats.percentage)}</strong>
              <span>asistencia</span>
            </div>
            <div className="stack">
              <p className="lead">
                Tienes {personalStats.present} presencias y {personalStats.absent} ausencias registradas.
              </p>
              <p className={`status-copy ${personalStats.percentage >= 80 ? 'ok' : 'warn'}`}>
                {personalStats.percentage >= 80 ? 'Estás dentro del rango recomendado.' : 'Estás fuera del rango recomendado.'}
              </p>
            </div>
          </div>
        )}

        <DataTable
          columns={currentRole === 'admin' ? ['Curso', 'Profesor', 'Asistencia', 'Ausencias', 'Estudiantes'] : ['Curso', 'Asistencia', 'Ausencias', 'Estudiantes']}
          rows={app.courseReportRows}
          rowRenderer={(course) => (
            <>
              <td>
                <strong>{course.name}</strong>
              </td>
              {currentRole === 'admin' && <td>{getUserById(app.users, course.professorId)?.name || 'Sin asignar'}</td>}
              <td>
                <span className={`badge ${course.percentage >= 80 ? 'badge-success' : 'badge-danger'}`}>
                  {formatPercent(course.percentage)}
                </span>
              </td>
              <td>{course.absentCount}</td>
              <td>{course.studentCount}</td>
            </>
          )}
        />
      </Card>
    );
  };

  const accessibleCoursesForHistory = (appState, role, user) => {
    if (role === 'admin') {
      return appState.courses;
    }

    return appState.courses.filter((course) =>
      role === 'professor' ? course.professorId === user.id : appState.enrollments.some(
        (enrollment) => enrollment.courseId === course.id && enrollment.studentId === user.id,
      ),
    );
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">CA</div>
          <div>
            <p className="eyebrow">Sistema de control</p>
            <h1>Asistencia</h1>
          </div>
        </div>

        <div className="profile-card">
          <p className="profile-name">{currentUser.name}</p>
          <span className="badge badge-primary">{roleLabels[currentRole]}</span>
          <p className="muted">{currentUser.email}</p>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button type="button" className="button button-ghost sidebar-logout" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Vista activa</p>
            <h2>{title}</h2>
          </div>
          <div className="topbar-actions">
            <span className="badge badge-soft">Datos simulados</span>
            <button type="button" className="button button-primary" onClick={handleLogout}>
              Salir
            </button>
          </div>
        </header>

        <section className="grid stats-grid">
          {app.dashboardStats.map((item) => (
            <StatCard key={item.label} {...item} />
          ))}
        </section>

        {visibleSection === 'dashboard' && renderDashboard()}
        {visibleSection === 'users' && renderUsers()}
        {visibleSection === 'courses' && renderCourses()}
        {visibleSection === 'attendance' && renderAttendance()}
        {visibleSection === 'history' && renderHistory()}
        {visibleSection === 'reports' && renderReports()}
      </main>

      {app.toast && <Toast {...app.toast} />}
    </div>
  );
}
