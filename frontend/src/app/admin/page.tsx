"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Users,
  User,
  Lock,
  Unlock,
  Loader2,
  AlertCircle,
  Eye,
  X,
  UserRound,
} from "lucide-react";
import { API_ENDPOINTS, apiRequest, ApiError } from "@/lib/api";

const ADMIN_TOKEN_KEY = "admin_token";

type Tab =
  | "overview"
  | "attendance"
  | "evaluations"
  | "students"
  | "retake-requests";

interface Teacher {
  _id: string;
  name: string;
  image?: string;
}

interface ClassRecord {
  _id: string;
  class: { _id: string; title: string };
  date: string;
  service: "first" | "second";
  studentCount: number;
  students: string[];
  teachers: Teacher[];
  createdAt: string;
}

interface TeacherGroup {
  teacherId: string;
  teacherName: string | null;
  teacherImage: string | undefined;
  studentCount: number;
  classes: Array<{ classId: string; classTitle: string; studentCount: number }>;
}

interface DateGroup {
  date: string;
  total: number;
  byTeacher: TeacherGroup[];
}

interface AttendanceStats {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  byDate: DateGroup[];
}

interface AttendanceRequest {
  _id: string;
  student: {
    _id: string;
    firstname: string;
    surname: string;
    phone: string;
  };
  class: { _id: string; title: string };
  item?: { _id: string; title: string } | null;
  teacher?: { _id: string; name: string } | null;
  date: string;
  service: "first" | "second";
  status: "pending" | "approved" | "rejected";
  reviewedBy?: { _id: string } | null;
  reviewedAt?: string | null;
  createdAt: string;
}

interface EvaluationRetakeRequest {
  _id: string;
  student: {
    _id: string;
    firstname: string;
    surname: string;
    phone: string;
  };
  evaluation: { _id: string; title: string };
  date: string;
  status: "pending" | "approved" | "rejected";
  reviewedBy?: { _id: string } | null;
  reviewedAt?: string | null;
  createdAt: string;
}

interface StudentRecord {
  _id: string;
  firstname: string;
  surname: string;
  phone: string;
  email?: string;
  address?: string;
  dob: string;
  status: string;
  createdAt: string;
  lastAttendance: {
    completed: boolean;
    completedAt?: string | null;
    teacher?: { _id: string; name: string } | null;
    itemId?: string;
    itemTitle?: string | null;
    classTitle?: string | null;
  } | null;
  latestTest: {
    id: string;
    itemId: string;
    evaluationTitle: string | null;
    classTitle: string | null;
    evaluationPassed: boolean;
    evaluationScore?: number | null;
    questionResults: Array<{
      questionId: string;
      type: "objective" | "theory";
      correct: boolean;
      score: number;
      maxScore: number;
      selectedOptionIds?: string[];
      submittedAnswer?: string;
    }>;
  } | null;
}

interface Evaluation {
  _id: string;
  title: string;
  position: number;
  open: boolean;
  class: { _id: string; title: string };
}

interface EvaluationDetail {
  evaluation: Evaluation;
  objectiveQuestions: Array<{
    _id: string;
    question: string;
    options: Array<{
      _id: string;
      text: string;
      isCorrect: boolean;
    }>;
  }>;
  theoryQuestions: Array<{
    _id: string;
    question: string;
    acceptableAnswers: string[];
  }>;
}

interface TestSheetData {
  student: {
    id: string;
    firstname: string;
    surname: string;
    phone: string;
  };
  evaluation: { id: string; title: string; class: any };
  score: {
    earned?: number | null;
    passed: boolean;
    completedAt?: string | null;
  } | null;
  objectiveQuestions: Array<{
    _id: string;
    question: string;
    options: Array<{
      _id: string;
      text: string;
      isCorrect: boolean;
      selected: boolean;
    }>;
    studentSelectedOptionIds: string[];
    studentCorrect: boolean;
    studentScore: number;
  }>;
  theoryQuestions: Array<{
    _id: string;
    question: string;
    acceptableAnswers: string[];
    studentAnswer: string;
    studentCorrect: boolean;
    studentScore: number;
  }>;
}

function adminRequest<T>(
  url: string,
  options: RequestInit = {},
  token: string,
): Promise<T> {
  return apiRequest<T>(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as ApiError)?.message || fallback;

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [statsLoaded, setStatsLoaded] = useState(false);

  const [requests, setRequests] = useState<AttendanceRequest[]>([]);
  const [requestsLoaded, setRequestsLoaded] = useState(false);
  const [isAttendanceLocked, setIsAttendanceLocked] = useState(false);
  const [lockLoaded, setLockLoaded] = useState(false);

  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [evaluationsLoaded, setEvaluationsLoaded] = useState(false);
  const [evalDetail, setEvalDetail] = useState<EvaluationDetail | null>(null);
  const [evalDetailId, setEvalDetailId] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");

  const [retakeRequests, setRetakeRequests] = useState<
    EvaluationRetakeRequest[]
  >([]);
  const [retakeRequestsLoaded, setRetakeRequestsLoaded] = useState(false);

  const [showTestSheet, setShowTestSheet] = useState(false);
  const [testSheetData, setTestSheetData] = useState<TestSheetData | null>(
    null,
  );
  const [testSheetLoading, setTestSheetLoading] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (savedToken) setToken(savedToken);
  }, []);

  const verifySession = useCallback(async () => {
    if (!token) return;

    try {
      await apiRequest(API_ENDPOINTS.adminVerify, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      setAuthenticated(true);
      setError("");
    } catch {
      setAuthenticated(false);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      setToken("");
    }
  }, [token]);

  useEffect(() => {
    if (token) void verifySession();
    else setAuthenticated(false);
  }, [token, verifySession]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();

    const form = event.currentTarget as HTMLFormElement;
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;

    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<{
        message: string;
        data: { admin: { id: string }; token: string };
      }>(API_ENDPOINTS.adminLogin, {
        method: "POST",
        body: JSON.stringify({ password }),
      });

      localStorage.setItem(ADMIN_TOKEN_KEY, response.data.token);
      setToken(response.data.token);
      setAuthenticated(true);
    } catch (err) {
      setError(getErrorMessage(err, "Invalid admin password."));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken("");
    setAuthenticated(false);

    setStats(null);
    setStatsLoaded(false);

    setRequests([]);
    setRequestsLoaded(false);

    setEvaluations([]);
    setEvaluationsLoaded(false);

    setStudents([]);
    setStudentsLoaded(false);

    setRetakeRequests([]);
    setRetakeRequestsLoaded(false);

    setIsAttendanceLocked(false);
    setLockLoaded(false);

    setEvalDetail(null);
    setEvalDetailId(null);

    setShowTestSheet(false);
    setTestSheetData(null);

    setStudentSearch("");
    setTab("overview");
  };

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminRequest<{
        message: string;
        data: AttendanceStats;
      }>(API_ENDPOINTS.adminAttendanceStats, { method: "GET" }, token);

      setStats(response.data);
      setStatsLoaded(true);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load attendance stats."));
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchLockStatus = useCallback(async () => {
    try {
      const response = await adminRequest<{
        message: string;
        data: { isLocked: boolean };
      }>(API_ENDPOINTS.adminAttendanceLock, { method: "GET" }, token);

      setIsAttendanceLocked(response.data.isLocked);
      setLockLoaded(true);
    } catch {
      setLockLoaded(true);
    }
  }, [token]);

  const toggleAttendanceLock = async () => {
    setLoading(true);
    setError("");

    try {
      await adminRequest(
        API_ENDPOINTS.adminAttendanceLock,
        {
          method: "POST",
          body: JSON.stringify({ isLocked: !isAttendanceLocked }),
        },
        token,
      );

      setSuccess(`Attendance ${!isAttendanceLocked ? "locked" : "unlocked"}.`);

      await fetchLockStatus();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to toggle attendance lock."));
    } finally {
      setLoading(false);
    }
  };

  const fetchRequests = useCallback(async () => {
    try {
      const response = await adminRequest<{
        message: string;
        data: AttendanceRequest[];
      }>(API_ENDPOINTS.adminAttendanceRequests, { method: "GET" }, token);

      setRequests(response.data);
      setRequestsLoaded(true);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load attendance requests."));
    }
  }, [token]);

  const resolveRequest = async (
    id: string,
    status: "approved" | "rejected",
  ) => {
    setLoading(true);

    try {
      await adminRequest(
        API_ENDPOINTS.adminResolveAttendanceRequest(id),
        {
          method: "POST",
          body: JSON.stringify({ status }),
        },
        token,
      );

      await fetchRequests();
      setSuccess(`Attendance request ${status}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to resolve request."));
    } finally {
      setLoading(false);
    }
  };

  const fetchEvaluations = useCallback(async () => {
    setLoading(true);

    try {
      const response = await adminRequest<{
        message: string;
        data: Evaluation[];
      }>(API_ENDPOINTS.adminEvaluations, { method: "GET" }, token);

      setEvaluations(response.data);
      setEvaluationsLoaded(true);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load evaluations."));
    } finally {
      setLoading(false);
    }
  }, [token]);

  const toggleEvaluation = async (id: string, open: boolean) => {
    setLoading(true);

    try {
      await adminRequest(
        API_ENDPOINTS.adminToggleEvaluation(id),
        {
          method: "POST",
          body: JSON.stringify({ open }),
        },
        token,
      );

      await fetchEvaluations();
      setSuccess(`Evaluation ${open ? "unlocked" : "locked"}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to toggle evaluation."));
    } finally {
      setLoading(false);
    }
  };

  const fetchEvaluationDetail = async (id: string) => {
    setLoading(true);
    setEvalDetailId(id);

    try {
      const response = await adminRequest<{
        message: string;
        data: EvaluationDetail;
      }>(API_ENDPOINTS.adminEvaluationById(id), { method: "GET" }, token);

      setEvalDetail(response.data);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load evaluation answers."));
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = useCallback(
    async (search = "") => {
      setLoading(true);

      try {
        const response = await adminRequest<{
          message: string;
          data: StudentRecord[];
        }>(
          `${API_ENDPOINTS.adminStudents}?search=${encodeURIComponent(search)}`,
          { method: "GET" },
          token,
        );

        setStudents(response.data);
        setStudentsLoaded(true);
      } catch (err) {
        setError(getErrorMessage(err, "Unable to load students."));
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  const fetchRetakeRequests = useCallback(async () => {
    setLoading(true);

    try {
      const response = await adminRequest<{
        message: string;
        data: EvaluationRetakeRequest[];
      }>(API_ENDPOINTS.adminEvaluationRetakeRequests, { method: "GET" }, token);

      setRetakeRequests(response.data);
      setRetakeRequestsLoaded(true);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load retake requests."));
    } finally {
      setLoading(false);
    }
  }, [token]);

  const resolveRetakeRequest = async (
    id: string,
    status: "approved" | "rejected",
  ) => {
    setLoading(true);

    try {
      await adminRequest(
        API_ENDPOINTS.adminResolveEvaluationRetakeRequest(id),
        {
          method: "POST",
          body: JSON.stringify({ status }),
        },
        token,
      );

      await fetchRetakeRequests();
      setSuccess(`Retake request ${status}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to resolve retake request."));
    } finally {
      setLoading(false);
    }
  };

  const viewTestSheet = async (studentId: string, evaluationId: string) => {
    setTestSheetLoading(true);
    setError("");

    try {
      const response = await adminRequest<{
        message: string;
        data: TestSheetData;
      }>(
        API_ENDPOINTS.adminStudentTestSheet(studentId, evaluationId),
        { method: "GET" },
        token,
      );

      setTestSheetData(response.data);
      setShowTestSheet(true);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load test sheet."));
    } finally {
      setTestSheetLoading(false);
    }
  };

  useEffect(() => {
    if (!authenticated) return;

    switch (tab) {
      case "overview":
        if (!statsLoaded) {
          void fetchStats();
          void fetchLockStatus();
        }
        break;

      case "attendance":
        if (!requestsLoaded || !lockLoaded) {
          void fetchRequests();
          void fetchLockStatus();
        }
        break;

      case "evaluations":
        if (!evaluationsLoaded) void fetchEvaluations();
        break;

      case "students":
        if (!studentsLoaded) void fetchStudents();
        break;

      case "retake-requests":
        if (!retakeRequestsLoaded) void fetchRetakeRequests();
        break;
    }
  }, [
    tab,
    authenticated,
    statsLoaded,
    requestsLoaded,
    lockLoaded,
    evaluationsLoaded,
    studentsLoaded,
    retakeRequestsLoaded,
    fetchStats,
    fetchLockStatus,
    fetchRequests,
    fetchEvaluations,
    fetchStudents,
    fetchRetakeRequests,
  ]);

  const totalStudents = stats?.totalStudents ?? 0;
  const totalTeachers = stats?.totalTeachers ?? 0;
  const totalClasses = stats?.totalClasses ?? 0;

  const grandTotalAttendance =
    stats?.byDate.reduce((sum: number, d: { total: number }) => sum + d.total, 0) ?? 0;

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-slate-50 px-3 pt-24 pb-5 sm:px-6 sm:pt-28 sm:pb-8 lg:px-8">
      <div className="mx-auto w-full max-w-7xl min-w-0">
        {!authenticated ? (
          <div className="mx-auto mt-12 w-full max-w-md sm:mt-20">
            <Panel>
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-2xl bg-orange-50 p-3 text-orange-600">
                  <ShieldAlert size={25} />
                </div>
                <h2 className="text-xl font-black text-slate-950">
                  Admin Panel
                </h2>
              </div>

              <p className="mb-6 text-sm leading-6 text-slate-500">
                Administrator access is required. Use the shared admin password
                to sign in.
              </p>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Admin password
                  </label>

                  <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-base text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
                  />
                </div>

                <PrimaryButton type="submit" loading={loading}>
                  Sign in
                  <ArrowRight size={18} />
                </PrimaryButton>
              </form>

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}
            </Panel>
          </div>
        ) : (
          <>
            <header className="mb-6 flex items-center justify-between gap-3 sm:mb-8">
              <div className="min-w-0">
                <h2 className="text-xl font-black text-slate-950 sm:text-2xl">
                  Admin Panel
                </h2>
                <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Sunday school attendance &amp; performance oversight
                </p>
              </div>

              <button
                onClick={handleLogout}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={15} />
                <span>Log out</span>
              </button>
            </header>

            <Feedback
              error={error}
              success={success}
              onDismiss={() => {
                setError("");
                setSuccess("");
              }}
            />

            <section className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:gap-4 lg:grid-cols-4">
              <StatCard
                title="Total Students"
                value={totalStudents}
                icon={<Users size={19} />}
              />
              <StatCard
                title="Total Teachers"
                value={totalTeachers}
                icon={<User size={19} />}
              />
              <StatCard
                title="Total Classes"
                value={totalClasses}
                icon={<Clock size={19} />}
              />
              <StatCard
                title="Total Attendance"
                value={grandTotalAttendance}
                icon={<CheckCircle2 size={19} />}
              />
            </section>

            <Tabs
              tabs={[
                { key: "overview", label: "Overview" },
                { key: "attendance", label: "Attendance" },
                { key: "evaluations", label: "Evaluations" },
                { key: "students", label: "Students" },
                { key: "retake-requests", label: "Retake Requests" },
              ]}
              active={tab}
              onChange={setTab}
            />

            <div className="min-w-0">
              {tab === "overview" && (
                <OverviewTab
                  stats={stats}
                  fetchStats={fetchStats}
                  loading={loading}
                  statsLoaded={statsLoaded}
                />
              )}

              {tab === "attendance" && (
                <AttendanceTab
                  isLocked={isAttendanceLocked}
                  toggleAttendanceLock={toggleAttendanceLock}
                  requests={requests}
                  fetchRequests={fetchRequests}
                  resolveRequest={resolveRequest}
                  loading={loading}
                  lockLoaded={lockLoaded}
                  requestsLoaded={requestsLoaded}
                />
              )}

              {tab === "evaluations" && (
                <EvaluationsTab
                  evaluations={evaluations}
                  fetchEvaluations={fetchEvaluations}
                  toggleEvaluation={toggleEvaluation}
                  fetchEvaluationDetail={fetchEvaluationDetail}
                  evalDetail={evalDetail}
                  evalDetailId={evalDetailId}
                  loading={loading}
                  evaluationsLoaded={evaluationsLoaded}
                />
              )}

              {tab === "students" && (
                <StudentsTab
                  students={students}
                  fetchStudents={fetchStudents}
                  loading={loading}
                  studentsLoaded={studentsLoaded}
                  viewTestSheet={viewTestSheet}
                  search={studentSearch}
                  setSearch={setStudentSearch}
                />
              )}

              {tab === "retake-requests" && (
                <RetakeRequestsTab
                  retakeRequests={retakeRequests}
                  fetchRetakeRequests={fetchRetakeRequests}
                  resolveRetakeRequest={resolveRetakeRequest}
                  loading={loading}
                  retakeRequestsLoaded={retakeRequestsLoaded}
                />
              )}
            </div>

            {showTestSheet && testSheetData && (
              <TestSheetModal
                data={testSheetData}
                loading={testSheetLoading}
                onClose={() => setShowTestSheet(false)}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}

// --------------------------------------------------
// SHARED COMPONENTS
// --------------------------------------------------

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 lg:p-7 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400 sm:text-[10px] sm:tracking-[0.2em]">
      {children}
    </p>
  );
}

function Spinner({ size = 20 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" />;
}

function PrimaryButton({
  children,
  onClick,
  disabled,
  type = "button",
  loading,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  loading?: boolean;
  className?: string;
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {loading ? <Spinner size={17} /> : children}
    </motion.button>
  );
}

function Feedback({
  error,
  success,
  onDismiss,
}: {
  error: string;
  success: string;
  onDismiss: () => void;
}) {
  const message = error || success;
  if (!message) return null;

  return (
    <div
      className={`mb-5 flex items-start gap-3 rounded-2xl border p-3 text-sm sm:p-4 ${
        error
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {error ? (
        <AlertCircle size={19} className="mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
      )}

      <p className="min-w-0 flex-1 break-words leading-6">{message}</p>

      <button
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100"
      >
        <X size={16} />
      </button>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-5">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <p className="min-w-0 text-[9px] font-bold uppercase leading-4 tracking-[0.08em] text-slate-400 sm:text-[10px] sm:tracking-[0.15em]">
          {title}
        </p>

        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 sm:h-10 sm:w-10">
          {icon}
        </div>
      </div>

      <p className="break-all text-xl font-black tabular-nums text-slate-900 sm:text-2xl lg:text-3xl">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

type TabItem = { key: Tab; label: string };

function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabItem[];
  active: Tab;
  onChange: (key: Tab) => void;
}) {
  return (
    <nav
      aria-label="Admin sections"
      className="mb-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-sm sm:mb-6"
    >
      <div className="flex min-w-max gap-1 lg:min-w-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            aria-current={active === t.key ? "page" : undefined}
            className={`min-h-10 shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-1 sm:px-5 ${
              active === t.key
                ? "bg-orange-50 text-orange-700 shadow-sm"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-100">
      {children}
    </div>
  );
}

function Table({
  children,
  minWidth = "600px",
}: {
  children: React.ReactNode;
  minWidth?: string;
}) {
  return (
    <table
      className="w-full border-collapse text-left text-sm"
      style={{ minWidth }}
    >
      {children}
    </table>
  );
}

function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <th className="whitespace-nowrap bg-slate-50 px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:px-4">
      {children}
    </th>
  );
}

function TableCell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td
      className={`border-b border-slate-100 px-3 py-3 align-middle text-slate-700 sm:px-4 ${className}`}
    >
      {children}
    </td>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles =
    status === "pending"
      ? "bg-orange-100 text-orange-700"
      : status === "approved" || status === "unlocked"
        ? "bg-emerald-100 text-emerald-700"
        : "bg-red-100 text-red-700";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${styles}`}
    >
      {status}
    </span>
  );
}

function RefreshButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-orange-600 transition hover:bg-orange-50 disabled:opacity-40"
    >
      <RefreshCw size={15} />
      Refresh
    </button>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="py-10 text-center text-sm text-slate-400">{children}</div>
  );
}

function LoadingState() {
  return (
    <div className="flex h-40 items-center justify-center">
      <Spinner size={26} />
    </div>
  );
}

// --------------------------------------------------
// OVERVIEW
// --------------------------------------------------

function OverviewTab({
  stats,
  fetchStats,
  loading,
  statsLoaded,
}: {
  stats: AttendanceStats | null;
  fetchStats: () => void;
  loading: boolean;
  statsLoaded: boolean;
}) {
  return (
    <Panel>
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <SectionLabel>ATTENDANCE OVERVIEW</SectionLabel>
          <h3 className="mt-1 text-lg font-black text-slate-900">
            Students per class
          </h3>
        </div>

        <RefreshButton
          onClick={fetchStats}
          disabled={loading || !statsLoaded}
        />
      </div>

      {loading && !stats && <LoadingState />}

      {stats && (
        <div className="mb-3 mt-7">
          <SectionLabel>
            ATTENDANCE BY SUNDAY &amp; TEACHER
          </SectionLabel>
        </div>
      )}

      {stats && (
        (stats.byDate ?? []).length === 0 ? (
          <EmptyState>No attendance records yet.</EmptyState>
        ) : (
          <div className="space-y-6">
            {(stats.byDate ?? []).map((dateGroup) => (
              <div key={dateGroup.date} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
                      Sunday
                    </p>
                    <h3 className="mt-1 text-lg font-black text-slate-900">
                      {new Date(dateGroup.date).toLocaleDateString(undefined, {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Total attendance: <span className="font-black">{dateGroup.total}</span>
                    </p>
                  </div>
                  <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700">
                    {dateGroup.byTeacher.length} teacher(s)
                  </span>
                </div>

                <TableWrap>
                  <Table minWidth="700px">
                    <thead>
                      <tr>
                        <TableHead>Teacher</TableHead>
                        <TableHead>Students</TableHead>
                        <TableHead>Classes</TableHead>
                      </tr>
                    </thead>
                    <tbody>
                      {(dateGroup.byTeacher ?? []).map((tg) => (
                        <tr key={tg.teacherId} className="border-b border-slate-100">
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-3">
                              {tg.teacherImage ? (
                                <img
                                  src={tg.teacherImage}
                                  alt={tg.teacherName || "Teacher"}
                                  className="h-10 w-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                                  <UserRound size={18} />
                                </div>
                              )}
                              <div>
                                <span className="text-sm font-semibold text-slate-800">
                                  {tg.teacherName || "Unassigned teacher"}
                                </span>
                                <p className="text-[10px] text-slate-400">
                                  {tg.studentCount} student(s)
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-semibold">
                            {tg.studentCount}
                          </TableCell>
                          <TableCell>
                            <ul className="text-sm text-slate-600 space-y-1">
                              {(tg.classes ?? []).map((c) => (
                                <li key={c.classId}>
                                  {c.classTitle}: {c.studentCount}
                                </li>
                              ))}
                            </ul>
                          </TableCell>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            ))}
          </div>
        )
      )}

      {!loading && !stats && statsLoaded && (
        <EmptyState>No attendance statistics available.</EmptyState>
      )}
    </Panel>
  );
}

// --------------------------------------------------
// ATTENDANCE
// --------------------------------------------------

function AttendanceTab({
  isLocked,
  toggleAttendanceLock,
  requests,
  fetchRequests,
  resolveRequest,
  loading,
  lockLoaded,
  requestsLoaded,
}: {
  isLocked: boolean;
  toggleAttendanceLock: () => void;
  requests: AttendanceRequest[];
  fetchRequests: () => void;
  resolveRequest: (id: string, status: "approved" | "rejected") => void;
  loading: boolean;
  lockLoaded: boolean;
  requestsLoaded: boolean;
}) {
  return (
    <Panel>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <SectionLabel>ATTENDANCE CONTROL</SectionLabel>
          <h3 className="mt-1 text-lg font-black text-slate-900">
            Lock attendance
          </h3>
          <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
            When locked, students cannot mark new attendance until an admin
            unlocks it or approves an extra-attendance request.
          </p>
        </div>

        <button
          onClick={toggleAttendanceLock}
          disabled={loading || !lockLoaded}
          className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold transition disabled:opacity-50 sm:w-auto ${
            isLocked
              ? "bg-red-700 text-white hover:bg-red-800"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {isLocked ? <Unlock size={16} /> : <Lock size={16} />}
          {isLocked ? "Unlock attendance" : "Lock attendance"}
        </button>
      </div>

      <div className="mt-7 border-t border-slate-100 pt-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <SectionLabel>EXTRA ATTENDANCE REQUESTS</SectionLabel>
            <h4 className="mt-1 text-sm font-black leading-5 text-slate-900">
              Students requesting a second class on the same Sunday
            </h4>
          </div>

          <RefreshButton
            onClick={fetchRequests}
            disabled={loading || !requestsLoaded}
          />
        </div>

        {requests.length ? (
          <TableWrap>
            <Table minWidth="760px">
              <thead>
                <tr>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Topic</TableHead>
                  <TableHead>Date / Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r._id}>
                    <TableCell className="font-medium">
                      {r.student.firstname} {r.student.surname}
                      <span className="mt-1 block text-xs text-slate-400">
                        {r.student.phone}
                      </span>
                    </TableCell>

                    <TableCell>{r.class?.title || "Unknown class"}</TableCell>

                    <TableCell>
                      {r.item?.title ? (
                        <span className="text-sm text-slate-700">
                          {r.item.title}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {new Date(r.date).toLocaleDateString()} · {r.service}
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={r.status} />
                    </TableCell>

                    <TableCell>
                      {r.status === "pending" ? (
                        <div className="flex flex-wrap gap-2">
                          <ActionButton
                            color="green"
                            onClick={() => resolveRequest(r._id, "approved")}
                          >
                            Approve
                          </ActionButton>

                          <ActionButton
                            color="red"
                            onClick={() => resolveRequest(r._id, "rejected")}
                          >
                            Reject
                          </ActionButton>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {r.reviewedAt ? "Reviewed" : "—"}
                        </span>
                      )}
                    </TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        ) : (
          <EmptyState>No extra attendance requests.</EmptyState>
        )}
      </div>
    </Panel>
  );
}

// --------------------------------------------------
// EVALUATIONS
// --------------------------------------------------

function EvaluationsTab({
  evaluations,
  fetchEvaluations,
  toggleEvaluation,
  fetchEvaluationDetail,
  evalDetail,
  evalDetailId,
  loading,
  evaluationsLoaded,
}: {
  evaluations: Evaluation[];
  fetchEvaluations: () => void;
  toggleEvaluation: (id: string, open: boolean) => void;
  fetchEvaluationDetail: (id: string) => void;
  evalDetail: EvaluationDetail | null;
  evalDetailId: string | null;
  loading: boolean;
  evaluationsLoaded: boolean;
}) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <Panel>
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <SectionLabel>EVALUATION LOCKING</SectionLabel>
          <h3 className="mt-1 text-lg font-black text-slate-900">
            Class evaluations
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Lock or unlock tests. Students can only submit when unlocked.
          </p>
        </div>

        <RefreshButton
          onClick={fetchEvaluations}
          disabled={loading || !evaluationsLoaded}
        />
      </div>

      {evalDetail && showDetail ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <SectionLabel>CORRECT ANSWERS (ADMIN ONLY)</SectionLabel>
              <h4 className="mt-1 break-words text-base font-black text-slate-900">
                {evalDetail.evaluation.title}
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Correct answers are marked. Not visible to students.
              </p>
            </div>

            <button
              onClick={() => setShowDetail(false)}
              className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-orange-600"
            >
              Back
            </button>
          </div>

          <div className="space-y-4">
            {evalDetail.objectiveQuestions.map((q, index) => (
              <div
                key={q._id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="text-sm font-semibold leading-6 text-slate-800">
                  {index + 1}. {q.question}
                </p>

                <div className="mt-3 space-y-3">
                  {q.options.map((o) => (
                    <div
                      key={o._id}
                      className="flex min-w-0 items-start gap-2 text-sm"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                          o.isCorrect
                            ? "border-emerald-200 bg-emerald-100 text-emerald-700"
                            : "border-slate-200 bg-slate-100 text-slate-400"
                        }`}
                      >
                        {o.isCorrect ? "✓" : ""}
                      </span>
                      <span className="min-w-0 break-words text-slate-700">
                        {o.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {evalDetail.theoryQuestions.map((q, index) => (
              <div
                key={q._id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="text-sm font-semibold leading-6 text-slate-800">
                  {index + 1}. {q.question}
                </p>
                <p className="mt-3 break-words text-xs leading-5 text-slate-500">
                  Acceptable answers: {q.acceptableAnswers.join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {loading && !evaluationsLoaded ? (
            <LoadingState />
          ) : evaluations.length ? (
            <TableWrap>
              <Table minWidth="680px">
                <thead>
                  <tr>
                    <TableHead>Evaluation</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </tr>
                </thead>
                <tbody>
                  {evaluations.map((e) => (
                    <tr key={e._id}>
                      <TableCell className="font-medium">{e.title}</TableCell>
                      <TableCell>{e.class.title}</TableCell>
                      <TableCell>
                        <StatusBadge status={e.open ? "unlocked" : "locked"} />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <ActionButton
                            color={e.open ? "red" : "green"}
                            onClick={() => toggleEvaluation(e._id, !e.open)}
                          >
                            {e.open ? "Lock" : "Unlock"}
                          </ActionButton>

                          <ActionButton
                            color="dark"
                            onClick={() => {
                              setShowDetail(true);
                              void fetchEvaluationDetail(e._id);
                            }}
                          >
                            View answers
                          </ActionButton>
                        </div>
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          ) : (
            <EmptyState>No evaluations available.</EmptyState>
          )}
        </>
      )}
    </Panel>
  );
}

// --------------------------------------------------
// STUDENTS
// --------------------------------------------------

function StudentsTab({
  students,
  fetchStudents,
  loading,
  studentsLoaded,
  viewTestSheet,
  search,
  setSearch,
}: {
  students: StudentRecord[];
  fetchStudents: (search?: string) => void;
  loading: boolean;
  studentsLoaded: boolean;
  viewTestSheet: (studentId: string, evaluationId: string) => void;
  search: string;
  setSearch: (v: string) => void;
}) {
  return (
    <Panel>
      <div className="mb-5 flex flex-col gap-4 sm:mb-6">
        <div>
          <SectionLabel>STUDENT RECORDS</SectionLabel>
          <h3 className="mt-1 text-lg font-black text-slate-900">
            All students
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Full details, last attendance, and test performance. Click a test to
            view the full sheet.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              void fetchStudents(e.target.value);
            }}
            placeholder="Search by name or phone..."
            className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 sm:flex-1"
          />

          <RefreshButton
            onClick={() => fetchStudents(search)}
            disabled={loading || !studentsLoaded}
          />
        </div>
      </div>

      {loading && !studentsLoaded ? (
        <LoadingState />
      ) : (
        <>
          <TableWrap>
            <Table minWidth="760px">
              <thead>
                <tr>
                  <TableHead>Student</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Last Attendance</TableHead>
                  <TableHead>Last Test</TableHead>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id}>
                    <TableCell className="font-semibold">
                      {s.firstname} {s.surname}
                    </TableCell>

                    <TableCell>{s.phone}</TableCell>

                    <TableCell>
                      {s.lastAttendance ? (
                        <>
                          <span>
                            {s.lastAttendance.completedAt
                              ? new Date(
                                  s.lastAttendance.completedAt,
                                ).toLocaleDateString()
                              : "—"}
                          </span>
                          <span className="mt-1 block max-w-48 text-xs leading-5 text-slate-400">
                            {s.lastAttendance.classTitle || "—"} ·{" "}
                            {s.lastAttendance.itemTitle || "—"}
                          </span>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    <TableCell>
                      {s.latestTest ? (
                        <div className="flex flex-col items-start gap-2">
                          <span
                            className={`text-xs font-bold ${
                              s.latestTest.evaluationPassed
                                ? "text-emerald-700"
                                : "text-red-600"
                            }`}
                          >
                            {s.latestTest.evaluationScore ?? 0}% ·{" "}
                            {s.latestTest.evaluationPassed
                              ? "Passed"
                              : "Not passed"}
                          </span>

                          <button
                            onClick={() => {
                              const itemId = s.latestTest?.itemId;
                              const evalId =
                                typeof itemId === "object"
                                  ? (itemId as any)._id
                                  : itemId;

                              if (evalId) {
                                viewTestSheet(s._id, evalId);
                              }
                            }}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
                          >
                            <Eye size={14} />
                            View test sheet
                          </button>
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>

          {!students.length && <EmptyState>No students found.</EmptyState>}
        </>
      )}
    </Panel>
  );
}

// --------------------------------------------------
// RETAKE REQUESTS
// --------------------------------------------------

function RetakeRequestsTab({
  retakeRequests,
  fetchRetakeRequests,
  resolveRetakeRequest,
  loading,
  retakeRequestsLoaded,
}: {
  retakeRequests: EvaluationRetakeRequest[];
  fetchRetakeRequests: () => void;
  resolveRetakeRequest: (id: string, status: "approved" | "rejected") => void;
  loading: boolean;
  retakeRequestsLoaded: boolean;
}) {
  return (
    <Panel>
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <SectionLabel>EVALUATION RETAKE REQUESTS</SectionLabel>
          <h3 className="mt-1 text-lg font-black text-slate-900">
            Students requesting to retake a test
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Students who failed an evaluation must request admin approval before
            retaking.
          </p>
        </div>

        <RefreshButton
          onClick={fetchRetakeRequests}
          disabled={loading || !retakeRequestsLoaded}
        />
      </div>

      {retakeRequests.length ? (
        <TableWrap>
          <Table minWidth="760px">
            <thead>
              <tr>
                <TableHead>Student</TableHead>
                <TableHead>Evaluation</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </tr>
            </thead>
            <tbody>
              {retakeRequests.map((r) => (
                <tr key={r._id}>
                  <TableCell className="font-medium">
                    {r.student.firstname} {r.student.surname}
                    <span className="mt-1 block text-xs text-slate-400">
                      {r.student.phone}
                    </span>
                  </TableCell>

                  <TableCell>{r.evaluation.title}</TableCell>

                  <TableCell>{new Date(r.date).toLocaleDateString()}</TableCell>

                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>

                  <TableCell>
                    {r.status === "pending" ? (
                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          color="green"
                          onClick={() =>
                            resolveRetakeRequest(r._id, "approved")
                          }
                        >
                          Approve
                        </ActionButton>

                        <ActionButton
                          color="red"
                          onClick={() =>
                            resolveRetakeRequest(r._id, "rejected")
                          }
                        >
                          Reject
                        </ActionButton>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {r.reviewedAt ? "Reviewed" : "—"}
                      </span>
                    )}
                  </TableCell>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      ) : (
        <EmptyState>
          {loading && !retakeRequestsLoaded
            ? "Loading requests..."
            : "No retake requests."}
        </EmptyState>
      )}
    </Panel>
  );
}

// --------------------------------------------------
// TEST SHEET MODAL
// --------------------------------------------------

function TestSheetModal({
  data,
  loading,
  onClose,
}: {
  data: TestSheetData;
  loading: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.25 }}
        role="dialog"
        aria-modal="true"
        aria-label="Student test sheet"
        className="flex h-[100dvh] w-full min-w-0 max-w-2xl flex-col overflow-hidden bg-white shadow-2xl"
      >
        {/* Fixed header */}
        <header className="z-10 flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <SectionLabel>STUDENT TEST SHEET</SectionLabel>

            <h3 className="mt-1 truncate text-base font-black text-slate-900 sm:text-lg">
              {data.student.firstname} {data.student.surname}
            </h3>

            <p className="mt-0.5 text-xs text-slate-500">
              {data.student.phone}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close test sheet"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>

        {/* Independently scrollable content */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-5 sm:px-6 sm:py-6"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {loading ? (
            <LoadingState />
          ) : (
            <div className="space-y-7">
              {/* Evaluation information */}
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <SectionLabel>EVALUATION</SectionLabel>

                <h4 className="mt-2 break-words text-base font-bold text-slate-900">
                  {data.evaluation.title}
                </h4>

                <p className="mt-1 text-xs text-slate-500">
                  Class: {data.evaluation.class?.title || "—"}
                </p>

                {data.score && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Score
                      </p>
                      <p
                        className={`mt-1 text-xl font-black ${
                          data.score.passed
                            ? "text-emerald-700"
                            : "text-red-700"
                        }`}
                      >
                        {data.score.earned ?? 0}%
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Result
                      </p>
                      <p
                        className={`mt-1 text-sm font-black ${
                          data.score.passed
                            ? "text-emerald-700"
                            : "text-red-700"
                        }`}
                      >
                        {data.score.passed ? "Passed" : "Not passed"}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Objective questions */}
              <section>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <SectionLabel>OBJECTIVE QUESTIONS</SectionLabel>
                    <h4 className="mt-1 text-base font-black text-slate-900">
                      Multiple choice
                    </h4>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    {data.objectiveQuestions.length} questions
                  </span>
                </div>

                <div className="space-y-4">
                  {data.objectiveQuestions.map((q, index) => (
                    <article
                      key={q._id}
                      className="rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="mb-4 flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-black text-slate-600">
                          {index + 1}
                        </span>

                        <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-6 text-slate-800">
                          {q.question}
                        </p>
                      </div>

                      <div className="space-y-3">
                        {q.options.map((o) => (
                          <div
                            key={o._id}
                            className={`flex min-w-0 items-start gap-3 rounded-xl border p-3 ${
                              o.isCorrect
                                ? "border-emerald-200 bg-emerald-50"
                                : o.selected
                                  ? "border-red-200 bg-red-50"
                                  : "border-slate-100 bg-slate-50"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                o.isCorrect
                                  ? "bg-emerald-600 text-white"
                                  : o.selected
                                    ? "bg-red-600 text-white"
                                    : "bg-slate-200 text-slate-500"
                              }`}
                            >
                              {o.isCorrect ? "✓" : o.selected ? "!" : ""}
                            </span>

                            <span className="min-w-0 flex-1 break-words text-sm leading-5 text-slate-700">
                              {o.text}
                            </span>

                            {o.selected && (
                              <span className="shrink-0 text-[9px] font-bold uppercase text-slate-500">
                                Selected
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <span className="text-xs text-slate-500">
                          {q.studentCorrect ? (
                            <span className="font-bold text-emerald-700">
                              Correct answer
                            </span>
                          ) : (
                            <span className="font-bold text-red-600">
                              Incorrect answer
                            </span>
                          )}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                          {q.studentScore}/1 mark
                        </span>
                      </div>
                    </article>
                  ))}
                </div>

                {!data.objectiveQuestions.length && (
                  <EmptyState>No objective questions.</EmptyState>
                )}
              </section>

              {/* Theory questions */}
              <section>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <SectionLabel>THEORY QUESTIONS</SectionLabel>
                    <h4 className="mt-1 text-base font-black text-slate-900">
                      Written responses
                    </h4>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    {data.theoryQuestions.length} questions
                  </span>
                </div>

                <div className="space-y-4">
                  {data.theoryQuestions.map((q, index) => (
                    <article
                      key={q._id}
                      className="rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="mb-4 flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-black text-slate-600">
                          {index + 1}
                        </span>

                        <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-6 text-slate-800">
                          {q.question}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Student's answer
                        </p>

                        <p className="break-words whitespace-pre-wrap text-sm leading-6 text-slate-700">
                          {q.studentAnswer || "No answer"}
                        </p>
                      </div>

                      <div className="mt-3 rounded-xl border border-slate-100 p-3">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Acceptable answers
                        </p>

                        <p className="break-words text-xs leading-5 text-slate-500">
                          {q.acceptableAnswers.join(" · ") || "—"}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <span className="text-xs font-bold">
                          {q.studentCorrect ? (
                            <span className="text-emerald-700">Correct</span>
                          ) : (
                            <span className="text-red-600">Incorrect</span>
                          )}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                          {q.studentScore}/2 marks
                        </span>
                      </div>
                    </article>
                  ))}
                </div>

                {!data.theoryQuestions.length && (
                  <EmptyState>No theory questions.</EmptyState>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Fixed footer */}
        <footer className="flex shrink-0 justify-end border-t border-slate-200 bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6">
          <button
            onClick={onClose}
            className="min-h-11 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 sm:w-auto"
          >
            Close test sheet
          </button>
        </footer>
      </motion.aside>
    </div>
  );
}

// --------------------------------------------------
// ACTION BUTTON
// --------------------------------------------------

function ActionButton({
  children,
  onClick,
  color,
}: {
  children: React.ReactNode;
  onClick: () => void;
  color: "green" | "red" | "dark";
}) {
  const styles = {
    green: "bg-emerald-600 text-white hover:bg-emerald-700",
    red: "bg-red-600 text-white hover:bg-red-700",
    dark: "bg-slate-900 text-white hover:bg-slate-800",
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex min-h-9 items-center justify-center rounded-lg px-3 py-2 text-[10px] font-bold transition sm:text-xs ${styles[color]}`}
    >
      {children}
    </button>
  );
}
