const baseDate = new Date();

const isoDaysAgo = (daysAgo) =>
  new Date(baseDate.getTime() - daysAgo * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

export const demoAccounts = [
  { label: 'Admin', email: 'admin@demo.com', password: 'admin123' },
  { label: 'Profesor', email: 'prof.laura@demo.com', password: 'prof123' },
  { label: 'Estudiante', email: 'esteban@demo.com', password: 'estu123' },
];

export const initialUsers = [
  {
    id: 'u-admin',
    name: 'Camila Torres',
    email: 'admin@demo.com',
    password: 'admin123',
    role: 'admin',
    active: true,
  },
  {
    id: 'u-prof-1',
    name: 'Laura Medina',
    email: 'prof.laura@demo.com',
    password: 'prof123',
    role: 'professor',
    active: true,
  },
  {
    id: 'u-prof-2',
    name: 'Jorge Salas',
    email: 'prof.jorge@demo.com',
    password: 'prof456',
    role: 'professor',
    active: true,
  },
  {
    id: 'u-stu-1',
    name: 'Esteban Rojas',
    email: 'esteban@demo.com',
    password: 'estu123',
    role: 'student',
    active: true,
  },
  {
    id: 'u-stu-2',
    name: 'Valeria Pardo',
    email: 'valeria@demo.com',
    password: 'estu234',
    role: 'student',
    active: true,
  },
  {
    id: 'u-stu-3',
    name: 'Mateo Gil',
    email: 'mateo@demo.com',
    password: 'estu345',
    role: 'student',
    active: true,
  },
  {
    id: 'u-stu-4',
    name: 'Sofía Márquez',
    email: 'sofia@demo.com',
    password: 'estu456',
    role: 'student',
    active: false,
  },
];

export const initialCourses = [
  {
    id: 'c-1',
    name: 'Fundamentos de Programación',
    professorId: 'u-prof-1',
  },
  {
    id: 'c-2',
    name: 'Bases de Datos',
    professorId: 'u-prof-2',
  },
  {
    id: 'c-3',
    name: 'Matemáticas Aplicadas',
    professorId: 'u-prof-1',
  },
];

export const initialEnrollments = [
  { id: 'm-1', courseId: 'c-1', studentId: 'u-stu-1' },
  { id: 'm-2', courseId: 'c-1', studentId: 'u-stu-2' },
  { id: 'm-3', courseId: 'c-1', studentId: 'u-stu-3' },
  { id: 'm-4', courseId: 'c-2', studentId: 'u-stu-2' },
  { id: 'm-5', courseId: 'c-2', studentId: 'u-stu-3' },
  { id: 'm-6', courseId: 'c-2', studentId: 'u-stu-4' },
  { id: 'm-7', courseId: 'c-3', studentId: 'u-stu-1' },
  { id: 'm-8', courseId: 'c-3', studentId: 'u-stu-3' },
  { id: 'm-9', courseId: 'c-3', studentId: 'u-stu-4' },
];

const createAttendanceBatch = (courseId, date, presentStudentIds) => {
  const rosterByCourse = {
    'c-1': ['u-stu-1', 'u-stu-2', 'u-stu-3'],
    'c-2': ['u-stu-2', 'u-stu-3', 'u-stu-4'],
    'c-3': ['u-stu-1', 'u-stu-3', 'u-stu-4'],
  };

  return rosterByCourse[courseId].map((studentId) => ({
    id: `${courseId}-${date}-${studentId}`,
    courseId,
    studentId,
    date,
    status: presentStudentIds.includes(studentId) ? 'present' : 'absent',
  }));
};

export const initialAttendance = [
  ...createAttendanceBatch('c-1', isoDaysAgo(3), ['u-stu-1', 'u-stu-2']),
  ...createAttendanceBatch('c-1', isoDaysAgo(1), ['u-stu-1', 'u-stu-2', 'u-stu-3']),
  ...createAttendanceBatch('c-2', isoDaysAgo(2), ['u-stu-2', 'u-stu-4']),
  ...createAttendanceBatch('c-2', isoDaysAgo(1), ['u-stu-2', 'u-stu-3']),
  ...createAttendanceBatch('c-3', isoDaysAgo(4), ['u-stu-1', 'u-stu-4']),
  ...createAttendanceBatch('c-3', isoDaysAgo(1), ['u-stu-1', 'u-stu-3', 'u-stu-4']),
];
