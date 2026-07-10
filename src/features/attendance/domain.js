import {
  initialAttendance,
  initialCourses,
  initialEnrollments,
  initialUsers,
} from '../../data/mockData';

export const STORAGE_KEY = 'attendance-demo-state-v2';

export const roleLabels = {
  admin: 'Administrador',
  professor: 'Profesor',
  student: 'Estudiante',
};

export const roleOptions = [
  { value: 'student', label: 'Estudiante' },
  { value: 'professor', label: 'Profesor' },
];

export const defaultLogin = {
  email: 'admin@demo.com',
  password: 'admin123',
};

export const emptyDrafts = {
  userName: '',
  userEmail: '',
  userPassword: '',
  userRole: 'student',
  courseName: '',
  courseProfessorId: '',
};

export const isoToday = () => new Date().toISOString().slice(0, 10);
export const isoDaysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

export const makeId = (prefix) => {
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  return `${prefix}-${token}`;
};

export const safeJsonParse = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

export const loadState = () => {
  if (typeof window === 'undefined') {
    return {
      users: initialUsers,
      courses: initialCourses,
      enrollments: initialEnrollments,
      attendance: initialAttendance,
      session: null,
    };
  }

  const cached = safeJsonParse(window.localStorage.getItem(STORAGE_KEY), null);

  if (cached) {
    return {
      users: cached.users ?? initialUsers,
      courses: cached.courses ?? initialCourses,
      enrollments: cached.enrollments ?? initialEnrollments,
      attendance: cached.attendance ?? initialAttendance,
      session: cached.session ?? null,
    };
  }

  return {
    users: initialUsers,
    courses: initialCourses,
    enrollments: initialEnrollments,
    attendance: initialAttendance,
    session: null,
  };
};

export const formatDate = (value) =>
  new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`));

export const formatPercent = (value) => `${Math.round(value)}%`;

export const getUserById = (users, userId) => users.find((user) => user.id === userId);
export const getCourseById = (courses, courseId) => courses.find((course) => course.id === courseId);

export const getCourseRoster = (courseId, enrollments, users) => {
  const studentIds = enrollments
    .filter((enrollment) => enrollment.courseId === courseId)
    .map((enrollment) => enrollment.studentId);

  return users.filter((user) => user.role === 'student' && studentIds.includes(user.id));
};

export const countStudentsInCourse = (courseId, enrollments) =>
  enrollments.filter((enrollment) => enrollment.courseId === courseId).length;

export const calculateCourseStats = (courseId, attendance, enrollments) => {
  const records = attendance.filter((record) => record.courseId === courseId);
  const presentCount = records.filter((record) => record.status === 'present').length;
  const absentCount = records.filter((record) => record.status === 'absent').length;
  const percentage = records.length ? (presentCount / records.length) * 100 : 0;

  return {
    studentCount: countStudentsInCourse(courseId, enrollments),
    presentCount,
    absentCount,
    percentage,
  };
};

export const calculateStudentStats = (studentId, attendance, enrollments) => {
  const records = attendance.filter((record) => record.studentId === studentId);
  const present = records.filter((record) => record.status === 'present').length;
  const absent = records.filter((record) => record.status === 'absent').length;
  const percentage = records.length ? (present / records.length) * 100 : 0;

  return {
    present,
    absent,
    percentage,
    courses: enrollments.filter((enrollment) => enrollment.studentId === studentId).length,
  };
};

export const getDashboardStats = ({ currentUser, currentRole, users, courses, enrollments, attendance }) => {
  if (currentRole === 'admin') {
    return [
      { label: 'Usuarios activos', value: users.filter((u) => u.active).length, note: 'Cuentas activas' },
      { label: 'Cursos', value: courses.length, note: 'Cursos creados' },
      { label: 'Matrículas', value: enrollments.length, note: 'Relaciones curso-estudiante' },
      { label: 'Registros', value: attendance.length, note: 'Asistencias almacenadas' },
    ];
  }

  if (currentRole === 'professor') {
    const assignedCourses = courses.filter((course) => course.professorId === currentUser.id);
    const records = attendance.filter((record) =>
      assignedCourses.some((course) => course.id === record.courseId),
    );
    const percentage = records.length
      ? (records.filter((record) => record.status === 'present').length / records.length) * 100
      : 0;

    return [
      { label: 'Cursos asignados', value: assignedCourses.length, note: 'Solo los tuyos' },
      { label: 'Asistencias', value: records.length, note: 'Historial disponible' },
      { label: 'Cumplimiento', value: formatPercent(percentage), note: 'Promedio general' },
      {
        label: 'Estudiantes',
        value: enrollments.filter((enrollment) =>
          assignedCourses.some((course) => course.id === enrollment.courseId),
        ).length,
        note: 'Matrículas asociadas',
      },
    ];
  }

  const stats = calculateStudentStats(currentUser.id, attendance, enrollments);
  return [
    {
      label: 'Asistencia',
      value: formatPercent(stats.percentage),
      note: stats.percentage >= 80 ? 'Dentro del rango' : 'Fuera del rango',
    },
    { label: 'Presencias', value: stats.present, note: 'Registros positivos' },
    { label: 'Ausencias', value: stats.absent, note: 'Registros negativos' },
    { label: 'Cursos', value: stats.courses, note: 'Materias matriculadas' },
  ];
};
