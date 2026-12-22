const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export const API_ENDPOINTS = {
  getNextClass: `${API_BASE_URL}/student/progress/get/nextclass`,
  createStudent: `${API_BASE_URL}/student/create`,
  getTeachers: `${API_BASE_URL}/student/teachers`,
  createProgress: `${API_BASE_URL}/student/progress/create`,
  getStudentFullRecord: `${API_BASE_URL}/student/progress/get`,
  updateStudentProgress: `${API_BASE_URL}/student/progress/update`,
  getClassEvaluation: `${API_BASE_URL}/class/evaluation/get`,
  scoreClassEvaluation: `${API_BASE_URL}/class/evaluation/score`,
  adminLogin: `${API_BASE_URL}/admin/login`,
  adminVerify: `${API_BASE_URL}/admin/verify`,
  adminAttendanceLock: `${API_BASE_URL}/admin/attendance/lock`,
  adminAttendanceStats: `${API_BASE_URL}/admin/attendance/stats`,
  adminToggleEvaluation: (id: string) =>
    `${API_BASE_URL}/admin/evaluation/${id}/lock`,
  adminEvaluations: `${API_BASE_URL}/admin/evaluations`,
  adminEvaluationById: (id: string) =>
    `${API_BASE_URL}/admin/evaluation/${id}`,
  adminStudents: `${API_BASE_URL}/admin/students`,
  adminAttendanceRequests: `${API_BASE_URL}/admin/attendance-requests`,
  adminResolveAttendanceRequest: (id: string) =>
    `${API_BASE_URL}/admin/attendance-requests/${id}/resolve`,
  adminEvaluationRetakeRequests: `${API_BASE_URL}/admin/evaluation-retake-requests`,
  adminResolveEvaluationRetakeRequest: (id: string) =>
    `${API_BASE_URL}/admin/evaluation-retake-requests/${id}/resolve`,
  adminStudentTestSheet: (studentId: string, evaluationId: string) =>
    `${API_BASE_URL}/admin/student-test-sheet/${studentId}/${evaluationId}`,
  studentRequestEvaluationRetake: `${API_BASE_URL}/student/evaluation-retake-request`,
};

export interface ApiError {
  message?: string;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      (result as ApiError).message || "Something went wrong.",
    ) as Error & { status?: number };

    error.status = response.status;
    throw error;
  }

  return result as T;
}
