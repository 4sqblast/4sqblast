const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export const API_ENDPOINTS = {
  getNextClass: `${API_BASE_URL}/student/progress/get/nextclass`,
  createStudent: `${API_BASE_URL}/student/create`,
  createProgress: `${API_BASE_URL}/student/progress/create`,
  getStudentFullRecord: `${API_BASE_URL}/student/progress/get`,
  updateStudentProgress: `${API_BASE_URL}/student/progress/update`,
  getClassEvaluation: `${API_BASE_URL}/class/evaluation/get`,
  scoreClassEvaluation: `${API_BASE_URL}/class/evaluation/score`,
};

interface ApiError {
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
