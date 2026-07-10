import { useEffect, useMemo, useState } from 'react';
import {
  calculateCourseStats,
  calculateStudentStats,
  defaultLogin,
  emptyDrafts,
  getCourseRoster,
  getDashboardStats,
  getUserById,
  isoDaysAgo,
  isoToday,
  loadState,
  makeId,
  STORAGE_KEY,
} from './domain';

export function useAttendanceApp() {
  const [state, setState] = useState(loadState);
  const [login, setLogin] = useState(defaultLogin);
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedCourseForAttendance, setSelectedCourseForAttendance] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(isoToday());
  const [historyRange, setHistoryRange] = useState({
    from: isoDaysAgo(14),
    to: isoToday(),
  });
  const [selectedHistoryCourseId, setSelectedHistoryCourseId] = useState('all');
  const [drafts, setDrafts] = useState(emptyDrafts);
  const [attendanceDraft, setAttendanceDraft] = useState({});

  const { users, courses, enrollments, attendance, session } = state;
  const currentUser = getUserById(users, session?.userId) ?? null;
  const currentRole = currentUser?.role ?? null;

  const activeCourses = useMemo(() => courses.filter(Boolean), [courses]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (!currentUser || currentRole !== 'professor') {
      return;
    }

    const assignedCourse = activeCourses.find((course) => course.professorId === currentUser.id);
    setSelectedCourseForAttendance((value) => value || assignedCourse?.id || activeCourses[0]?.id || '');
  }, [activeCourses, currentRole, currentUser]);

  useEffect(() => {
    if (!selectedCourseForAttendance) {
      setAttendanceDraft({});
      return;
    }

    const roster = getCourseRoster(selectedCourseForAttendance, enrollments, users);
    const draft = roster.reduce((acc, student) => {
      acc[student.id] = true;
      return acc;
    }, {});
    setAttendanceDraft(draft);
  }, [selectedCourseForAttendance, enrollments, users]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!selectedUserId) {
      setDrafts((previous) => ({ ...previous, userName: '', userEmail: '', userPassword: '', userRole: 'student' }));
      return;
    }

    const user = users.find((item) => item.id === selectedUserId);
    if (user) {
      setDrafts((previous) => ({
        ...previous,
        userName: user.name,
        userEmail: user.email,
        userPassword: user.password,
        userRole: user.role,
      }));
    }
  }, [selectedUserId, users]);

  useEffect(() => {
    if (!selectedCourseId) {
      setDrafts((previous) => ({ ...previous, courseName: '', courseProfessorId: '' }));
      return;
    }

    const course = courses.find((item) => item.id === selectedCourseId);
    if (course) {
      setDrafts((previous) => ({
        ...previous,
        courseName: course.name,
        courseProfessorId: course.professorId,
      }));
    }
  }, [courses, selectedCourseId]);

  const updateState = (recipe) => {
    setState((previous) => recipe(previous));
  };

  const authenticate = () => {
    setAuthError('');

    const user = users.find((item) => item.email.toLowerCase() === login.email.toLowerCase());

    if (!user) {
      setAuthError('No encontramos una cuenta con ese correo.');
      return false;
    }

    if (!user.active) {
      setAuthError('La cuenta está desactivada.');
      return false;
    }

    if (user.password !== login.password) {
      setAuthError('La contraseña no coincide.');
      return false;
    }

    updateState((previous) => ({ ...previous, session: { userId: user.id } }));
    setToast({ type: 'success', text: `Sesión iniciada como ${user.name}.` });
    return true;
  };

  const signOut = () => {
    updateState((previous) => ({ ...previous, session: null }));
    setToast({ type: 'info', text: 'Sesión cerrada.' });
  };

  const saveUser = () => {
    if (!drafts.userName.trim() || !drafts.userEmail.trim() || !drafts.userPassword.trim()) {
      setToast({ type: 'danger', text: 'Completa nombre, correo y contraseña.' });
      return false;
    }

    const payload = {
      name: drafts.userName.trim(),
      email: drafts.userEmail.trim().toLowerCase(),
      password: drafts.userPassword.trim(),
      role: drafts.userRole,
      active: true,
    };

    const duplicated = users.some((user) => user.email.toLowerCase() === payload.email && user.id !== selectedUserId);
    if (duplicated) {
      setToast({ type: 'danger', text: 'Ya existe un usuario con ese correo.' });
      return false;
    }

    updateState((previous) => {
      if (selectedUserId) {
        return {
          ...previous,
          users: previous.users.map((user) => (user.id === selectedUserId ? { ...user, ...payload } : user)),
        };
      }

      return {
        ...previous,
        users: [...previous.users, { id: makeId('u'), ...payload }],
      };
    });

    setSelectedUserId(null);
    setDrafts(emptyDrafts);
    setToast({ type: 'success', text: selectedUserId ? 'Usuario actualizado.' : 'Usuario creado.' });
    return true;
  };

  const saveCourse = () => {
    if (!drafts.courseName.trim()) {
      setToast({ type: 'danger', text: 'Escribe el nombre del curso.' });
      return false;
    }

    const payload = {
      name: drafts.courseName.trim(),
      professorId: drafts.courseProfessorId || '',
    };

    updateState((previous) => {
      if (selectedCourseId) {
        return {
          ...previous,
          courses: previous.courses.map((course) => (course.id === selectedCourseId ? { ...course, ...payload } : course)),
        };
      }

      return {
        ...previous,
        courses: [...previous.courses, { id: makeId('c'), ...payload }],
      };
    });

    setSelectedCourseId(null);
    setDrafts(emptyDrafts);
    setToast({ type: 'success', text: selectedCourseId ? 'Curso actualizado.' : 'Curso creado.' });
    return true;
  };

  const saveAttendance = () => {
    if (!selectedCourseForAttendance) {
      setToast({ type: 'danger', text: 'Selecciona un curso.' });
      return false;
    }

    const exists = attendance.some(
      (record) => record.courseId === selectedCourseForAttendance && record.date === attendanceDate,
    );

    if (exists) {
      setToast({ type: 'danger', text: 'Ya existe asistencia para ese curso y fecha.' });
      return false;
    }

    const roster = getCourseRoster(selectedCourseForAttendance, enrollments, users);
    const newRecords = roster.map((student) => ({
      id: makeId('a'),
      courseId: selectedCourseForAttendance,
      studentId: student.id,
      date: attendanceDate,
      status: attendanceDraft[student.id] === false ? 'absent' : 'present',
    }));

    updateState((previous) => ({
      ...previous,
      attendance: [...previous.attendance, ...newRecords],
    }));

    setToast({ type: 'success', text: 'Asistencia guardada.' });
    return true;
  };

  const updateAttendanceRecord = (recordId, status) => {
    updateState((previous) => ({
      ...previous,
      attendance: previous.attendance.map((record) => (record.id === recordId ? { ...record, status } : record)),
    }));
    setToast({ type: 'success', text: 'Registro actualizado.' });
  };

  const deleteUser = (userId) => {
    const target = getUserById(users, userId);
    if (!target || target.role === 'admin') {
      return false;
    }

    updateState((previous) => ({
      ...previous,
      users: previous.users.filter((user) => user.id !== userId),
      courses: previous.courses.map((course) =>
        course.professorId === userId ? { ...course, professorId: '' } : course,
      ),
      enrollments: previous.enrollments.filter((enrollment) => enrollment.studentId !== userId),
      attendance: previous.attendance.filter((record) => record.studentId !== userId),
    }));

    setToast({ type: 'info', text: 'Usuario eliminado.' });
    return true;
  };

  const deleteCourse = (courseId) => {
    updateState((previous) => ({
      ...previous,
      courses: previous.courses.filter((course) => course.id !== courseId),
      enrollments: previous.enrollments.filter((enrollment) => enrollment.courseId !== courseId),
      attendance: previous.attendance.filter((record) => record.courseId !== courseId),
    }));
    setToast({ type: 'info', text: 'Curso eliminado.' });
  };

  const toggleUserActive = (userId) => {
    updateState((previous) => ({
      ...previous,
      users: previous.users.map((user) =>
        user.id === userId ? { ...user, active: !user.active } : user,
      ),
    }));
  };

  const saveEnrollments = (courseId, studentIds) => {
    updateState((previous) => ({
      ...previous,
      enrollments: [
        ...previous.enrollments.filter((enrollment) => enrollment.courseId !== courseId),
        ...studentIds.map((studentId) => ({ id: makeId('m'), courseId, studentId })),
      ],
    }));
  };

  const filteredAttendance = useMemo(
    () =>
      attendance
        .filter((record) => {
          const matchesCourse = selectedHistoryCourseId === 'all' || record.courseId === selectedHistoryCourseId;
          const matchesRange = record.date >= historyRange.from && record.date <= historyRange.to;
          return matchesCourse && matchesRange;
        })
        .filter((record) => {
          if (currentRole === 'student') {
            return record.studentId === currentUser.id;
          }

          if (currentRole === 'professor') {
            const assignedCourses = courses.filter((course) => course.professorId === currentUser.id).map((course) => course.id);
            return assignedCourses.includes(record.courseId);
          }

          return true;
        })
        .sort((left, right) => right.date.localeCompare(left.date)),
    [attendance, courses, currentRole, currentUser, historyRange.from, historyRange.to, selectedHistoryCourseId],
  );

  const dashboardStats = currentUser
    ? getDashboardStats({ currentUser, currentRole, users, courses, enrollments, attendance })
    : [];

  const courseReportRows = useMemo(
    () =>
      courses
        .filter((course) => {
          if (currentRole === 'professor') {
            return course.professorId === currentUser.id;
          }

          if (currentRole === 'student') {
            return enrollments.some(
              (enrollment) => enrollment.courseId === course.id && enrollment.studentId === currentUser.id,
            );
          }

          return true;
        })
        .map((course) => ({
          ...course,
          ...calculateCourseStats(course.id, attendance, enrollments),
        })),
    [attendance, courses, currentRole, currentUser, enrollments],
  );

  const professorCourses = courses.filter((course) => course.professorId === currentUser?.id);

  return {
    state,
    users,
    courses,
    enrollments,
    attendance,
    session,
    currentUser,
    currentRole,
    activeCourses,
    login,
    setLogin,
    authError,
    toast,
    searchTerm,
    setSearchTerm,
    roleFilter,
    setRoleFilter,
    selectedUserId,
    setSelectedUserId,
    selectedCourseId,
    setSelectedCourseId,
    selectedCourseForAttendance,
    setSelectedCourseForAttendance,
    attendanceDate,
    setAttendanceDate,
    historyRange,
    setHistoryRange,
    selectedHistoryCourseId,
    setSelectedHistoryCourseId,
    drafts,
    setDrafts,
    attendanceDraft,
    setAttendanceDraft,
    filteredAttendance,
    dashboardStats,
    courseReportRows,
    professorCourses,
    authenticate,
    signOut,
    saveUser,
    saveCourse,
    saveAttendance,
    updateAttendanceRecord,
    deleteUser,
    deleteCourse,
    toggleUserActive,
    saveEnrollments,
    setToast,
  };
}
