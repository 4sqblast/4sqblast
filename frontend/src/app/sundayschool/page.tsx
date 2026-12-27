"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  Variants,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  History,
  LockKeyhole,
  LogOut,
  Loader2,
  Phone,
  RefreshCw,
  Sparkles,
  UserRound,
  Users,
  ClipboardCheck,
  Trophy,
  BookMarked,
  AlertCircle,
  RotateCcw,
  ChartNoAxesCombined,
} from "lucide-react";
import { API_ENDPOINTS, apiRequest } from "@/lib/api";

const STORAGE_KEY = "attendance_student_phone";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface Teacher {
  _id: string;
  name: string;
  image?: string;
}

interface ClassInfo {
  _id: string;
  title: string;
  teachers: Teacher[];
}

interface ProgressItem {
  type: "topic" | "test";
  id: string;
  name: string;
  position: number;
  class: ClassInfo;
  status: "completed" | "current" | "upcoming" | "skipped";
}

interface NextClassResponse {
  type: "next";
  data: {
    next: ProgressItem | null;
    topics: ProgressItem[];
  };
}

type ProgressResponse =
  | NextClassResponse
  | { type: "completed"; message: string }
  | { type: "error"; message: string };

interface ApiError extends Error {
  status?: number;
}

interface StudentResponse {
  message: string;
  data: { _id: string; phone: string };
}

interface StudentProgressRecord {
  _id: string;
  completed: boolean;
  completedAt?: string;
  teacher?: Teacher | null;
  evaluationPassed?: boolean;
  evaluationScore?: number;
}

interface CurriculumItem {
  type: "topic" | "test";
  _id: string;
  name: string;
  position: number;
  class: ClassInfo;
  completed: boolean;
  studentProgress: StudentProgressRecord | null;
}

interface StudentFullRecord {
  student: {
    _id: string;
    firstname: string;
    lastname: string;
    phone: string;
    address: string;
    dob: string;
    status: string;
  };
  curriculum: CurriculumItem[];
}

interface FullRecordResponse {
  message: string;
  data: StudentFullRecord;
}

interface UpdateProgressResponse {
  message: string;
  data: { matchedCount: number; modifiedCount: number };
}

interface EvaluationOption {
  _id: string;
  text: string;
  objectiveQuestion: string;
}

interface ObjectiveQuestion {
  _id: string;
  question: string;
  answerType: "single" | "multiple";
  options: EvaluationOption[];
}

interface TheoryQuestion {
  _id: string;
  question: string;
}

interface ClassEvaluationData {
  evaluation: {
    _id: string;
    title: string;
    position: number;
    open: boolean;
    class: { _id: string; title: string };
  };
  objectiveQuestions: ObjectiveQuestion[];
  theoryQuestions: TheoryQuestion[];
}

interface EvaluationResponse {
  message: string;
  data: ClassEvaluationData;
}

interface EvaluationResult {
  evaluation: { id: string; title: string };
  score: {
    earned: number;
    maximum: number;
    percentage: number;
  };
  passed: boolean;
  questionResults: QuestionResult[];
  studentProgress: {
    _id: string;
    completed: boolean;
    evaluationPassed: boolean;
    evaluationScore: number;
  };
}

interface QuestionResult {
  questionId: string;
  type: "objective" | "theory";
  correct: boolean;
  score: number;
  maxScore: number;
  selectedOptionIds?: string[];
  submittedAnswer?: string;
}

type Stage = "phone" | "signup" | "attendance" | "completed";
type ActiveView = "next-class" | "full-record";

// --------------------------------------------------
// ANIMATION CONFIGURATION
// --------------------------------------------------

const pageVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: { duration: 0.2 },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.075,
    },
  },
};

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const spring = {
  type: "spring" as const,
  stiffness: 280,
  damping: 24,
};

// --------------------------------------------------
// REUSABLE UI
// --------------------------------------------------

function Spinner({ size = 20 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" />;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
      {children}
    </p>
  );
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
      whileHover={!disabled && !loading ? { y: -2 } : undefined}
      whileTap={!disabled && !loading ? { scale: 0.98 } : undefined}
      transition={spring}
      className={`flex w-full items-center justify-center gap-2 rounded-2xl bg-red-700 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-orange-600/15 transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${className}`}
    >
      {loading ? <Spinner size={18} /> : children}
    </motion.button>
  );
}

function IconBox({
  children,
  color = "orange",
  size = "normal",
}: {
  children: React.ReactNode;
  color?: "orange" | "dark" | "green" | "cream";
  size?: "normal" | "large";
}) {
  const colors = {
    orange: "bg-orange-100 text-orange-700",
    dark: "bg-slate-900 text-white",
    green: "bg-emerald-100 text-emerald-700",
    cream: "bg-amber-100 text-amber-800",
  };

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring}
      className={`flex shrink-0 items-center justify-center rounded-2xl ${colors[color]} ${
        size === "large" ? "h-16 w-16" : "h-12 w-12"
      }`}
    >
      {children}
    </motion.div>
  );
}

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      variants={staggerItem}
      className={`rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7 ${className}`}
    >
      {children}
    </motion.section>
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
    <AnimatePresence mode="wait">
      <motion.div
        key={message}
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className={`fixed inset-x-0 top-4 z-[100] mx-auto flex w-[calc(100%-2rem)] max-w-3xl items-start gap-3 rounded-2xl border p-4 text-sm shadow-xl ${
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

        <p className="flex-1 leading-6">{message}</p>

        <button
          onClick={onDismiss}
          className="text-current opacity-60 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          ×
        </button>
      </motion.div>
    </AnimatePresence>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  readOnly = false,
  required = true,
  max,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
  required?: boolean;
  max?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold text-slate-700">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        required={required}
        max={max}
        className={`w-full rounded-2xl border border-slate-200 px-4 py-3.5 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 ${
          readOnly ? "bg-slate-50 text-slate-500" : "bg-white"
        }`}
      />
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm"
    >
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
        {icon}
      </div>
      <h2 className="mt-5 text-xl font-bold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>
    </motion.div>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function AttendancePage() {
  const shouldReduceMotion = useReducedMotion();

  const [stage, setStage] = useState<Stage>("phone");

  const [phone, setPhone] = useState("");
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [address, setAddress] = useState("");
  const [dobMonth, setDobMonth] = useState("");
  const [dobDay, setDobDay] = useState("");
  const [status, setStatus] = useState("Student");

  const [nextClass, setNextClass] = useState<ProgressItem | null>(null);
  const [upcomingTopics, setUpcomingTopics] = useState<ProgressItem[]>([]);
  const [completedMessage, setCompletedMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeView, setActiveView] = useState<ActiveView>("next-class");

  const [studentRecord, setStudentRecord] = useState<StudentFullRecord | null>(
    null,
  );

  const [recordLoading, setRecordLoading] = useState(false);
  const [updatingProgress, setUpdatingProgress] = useState<string | null>(null);

  const [evaluation, setEvaluation] = useState<ClassEvaluationData | null>(
    null,
  );

  const [evaluationLoading, setEvaluationLoading] = useState(false);
  const [evaluationSubmitting, setEvaluationSubmitting] = useState(false);
  const [showEvaluation, setShowEvaluation] = useState(false);

  const [allTeachers, setAllTeachers] = useState<Teacher[]>([]);
  const [teachersLoading, setTeachersLoading] = useState(false);

  const [objectiveAnswers, setObjectiveAnswers] = useState<
    Record<string, string[]>
  >({});

  const [theoryAnswers, setTheoryAnswers] = useState<Record<string, string>>(
    {},
  );

  const [evaluationResult, setEvaluationResult] =
    useState<EvaluationResult | null>(null);

  const [retakeRequestStatus, setRetakeRequestStatus] = useState<
    "idle" | "pending" | "approved" | "rejected" | null
  >(null);

  // --------------------------------------------------
  // FETCH NEXT ACTIVITY
  // --------------------------------------------------

  const fetchNextClass = useCallback(async (studentPhone: string) => {
    setLoading(true);
    setError("");
    setSuccess("");
    setSelectedTeacherId("");
    setUpcomingTopics([]);

    try {
      const response = await apiRequest<ProgressResponse>(
        API_ENDPOINTS.getNextClass,
        {
          method: "POST",
          body: JSON.stringify({ phone: studentPhone }),
        },
      );
      // console.log(response);

      if (response.type === "error") {
        setError(response.message || "Unable to retrieve your next class.");
        setStage("phone");
        return;
      }

      if (response.type === "completed") {
        setNextClass(null);
        setCompletedMessage(
          response.message || "You have completed the curriculum",
        );
        setStage("completed");
        return;
      }

      // response.type === "next"
      const { next, topics = [] } = response.data || {};

      if (!next) {
        setNextClass(null);

        const safeUpcoming = Array.isArray(topics) ? topics : [];

        setCompletedMessage(
          safeUpcoming.length
            ? "No more upcoming topics available."
            : "You have completed the curriculum",
        );

        setStage("completed");
      } else {
        setNextClass(next as ProgressItem);

        setUpcomingTopics(Array.isArray(topics) ? topics : []);
        setStage("attendance");
      }

      localStorage.setItem(STORAGE_KEY, studentPhone);
    } catch (err) {
      const apiError = err as ApiError;

      if (apiError.status === 404) {
        setStage("signup");
        setFirstname("");
        setLastname("");
      } else {
        setError(apiError.message || "Unable to retrieve your next class.");
        setStage("phone");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // --------------------------------------------------
  // INITIAL SESSION
  // --------------------------------------------------

  useEffect(() => {
    const savedPhone = localStorage.getItem(STORAGE_KEY);

    if (savedPhone) {
      setPhone(savedPhone);
      void fetchNextClass(savedPhone);
    }
  }, [fetchNextClass]);

  // --------------------------------------------------
  // PHONE LOOKUP
  // --------------------------------------------------

  const handlePhoneSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleaned = phone.trim();

    if (!cleaned) {
      setError("Please enter your phone number.");
      return;
    }

    setPhone(cleaned);
    await fetchNextClass(cleaned);
  };

  // --------------------------------------------------
  // REGISTRATION
  // --------------------------------------------------

  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      await apiRequest<StudentResponse>(API_ENDPOINTS.createStudent, {
        method: "POST",
        body: JSON.stringify({
          firstname: firstname.trim(),
          lastname: lastname.trim(),
          phone: phone.trim(),
          address: address.trim(),
          dob: `${dobMonth.padStart(2, "0")}-${dobDay.padStart(2, "0")}`,
          status: status.trim(),
        }),
      });

      localStorage.setItem(STORAGE_KEY, phone.trim());

      await fetchNextClass(phone.trim());
    } catch (err) {
      setError((err as ApiError).message || "Unable to register student.");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // ATTENDANCE
  // --------------------------------------------------

  const handleAttendance = async () => {
    if (!nextClass || nextClass.type !== "topic" || !phone) return;

    if (!selectedTeacherId) {
      setError("Please select the teacher who took this topic.");
      return;
    }

    setAttendanceLoading(true);
    setError("");

    try {
      const response = await apiRequest<{
        message: string;
        data: { requestCreated?: boolean };
      }>(API_ENDPOINTS.createProgress, {
        method: "POST",
        body: JSON.stringify({
          studentPhoneNumber: phone,
          itemId: nextClass.id,
          completed: true,
          teacherId: selectedTeacherId,
        }),
      });

      if (response.data.requestCreated) {
        setSuccess(
          response.message ||
            "Your request to mark attendance for multiple topics on a single Sunday has been submitted and is pending admin approval.",
        );
      } else {
        setSuccess("Attendance recorded successfully.");
        await fetchNextClass(phone);
      }
    } catch (err) {
      setError((err as ApiError).message || "Unable to record attendance.");
    } finally {
      setAttendanceLoading(false);
    }
  };

  const loadTeachers = useCallback(async () => {
    if (allTeachers.length) return;
    setTeachersLoading(true);
    try {
      const response = await apiRequest<{
        message: string;
        data: Teacher[];
      }>(API_ENDPOINTS.getTeachers, { method: "GET" });
      setAllTeachers(response.data);
    } catch {
      // Non-fatal: fall back to the class teachers already on nextClass.
    } finally {
      setTeachersLoading(false);
    }
  }, [allTeachers.length]);

  useEffect(() => {
    if (nextClass?.type === "topic") {
      void loadTeachers();
    }
  }, [nextClass?.type, loadTeachers]);

  // --------------------------------------------------
  // FULL STUDENT RECORD
  // --------------------------------------------------

  const fetchStudentRecord = async () => {
    if (!phone) return;

    setRecordLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({
        studentPhoneNumber: phone,
      });

      const response = await apiRequest<FullRecordResponse>(
        `${API_ENDPOINTS.getStudentFullRecord}?${query.toString()}`,
        { method: "GET" },
      );

      setStudentRecord(response.data);
      setActiveView("full-record");
      setShowEvaluation(false);
    } catch (err) {
      setError(
        (err as ApiError).message || "Unable to retrieve your learning record.",
      );
    } finally {
      setRecordLoading(false);
    }
  };

  // --------------------------------------------------
  // MANUAL PROGRESS UPDATE
  // --------------------------------------------------

  const handleProgressUpdate = async (
    item: CurriculumItem,
    completed: boolean,
  ) => {
    const progressId = item.studentProgress?._id;

    if (!progressId) {
      setError("This activity has no existing attendance record.");
      return;
    }

    setUpdatingProgress(progressId);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<UpdateProgressResponse>(
        API_ENDPOINTS.updateStudentProgress,
        {
          method: "PUT",
          body: JSON.stringify({
            studentPhoneNumber: phone,
            progress: [{ progressId, completed }],
          }),
        },
      );

      if (response.data.matchedCount !== 1) {
        throw new Error("Attendance record could not be updated.");
      }

      setStudentRecord((previous) =>
        previous
          ? {
              ...previous,
              curriculum: previous.curriculum.map((entry) =>
                entry._id === item._id && entry.type === item.type
                  ? {
                      ...entry,
                      completed,
                      studentProgress: entry.studentProgress
                        ? {
                            ...entry.studentProgress,
                            completed,
                            completedAt: completed
                              ? new Date().toISOString()
                              : undefined,
                            teacher: completed
                              ? entry.studentProgress.teacher
                              : null,
                          }
                        : null,
                    }
                  : entry,
              ),
            }
          : previous,
      );

      setSuccess("Attendance record updated.");

      await fetchNextClass(phone);
      setActiveView("full-record");
    } catch (err) {
      setError((err as ApiError).message || "Unable to update attendance.");
    } finally {
      setUpdatingProgress(null);
    }
  };

  // --------------------------------------------------
  // EVALUATION
  // --------------------------------------------------

  const startEvaluation = async () => {
    if (!nextClass || nextClass.type !== "test") return;

    // If the student previously failed this evaluation, they need an approved
    // retake request before they can start again.
    if (
      evaluationResult &&
      !evaluationResult.passed &&
      retakeRequestStatus !== "approved"
    ) {
      if (retakeRequestStatus === "pending") {
        setError("Your retake request is pending admin approval.");
        return;
      }
      if (retakeRequestStatus === "rejected") {
        setError("Your retake request was rejected. Please contact an admin.");
        return;
      }
      // No request yet: create one.
      await requestEvaluationRetake();
      return;
    }

    setEvaluationLoading(true);
    setError("");

    try {
      const response = await apiRequest<EvaluationResponse>(
        `${API_ENDPOINTS.getClassEvaluation}?evaluationId=${encodeURIComponent(
          nextClass.id,
        )}`,
        { method: "GET" },
      );

      if (!response.data.evaluation.open) {
        setError("This evaluation is currently closed.");
        return;
      }

      setEvaluation(response.data);
      setObjectiveAnswers({});
      setTheoryAnswers({});
      setEvaluationResult(null);
      setRetakeRequestStatus(null);
      setShowEvaluation(true);
    } catch (err) {
      setError((err as ApiError).message || "Unable to load evaluation.");
    } finally {
      setEvaluationLoading(false);
    }
  };

  const requestEvaluationRetake = async () => {
    if (!phone || !nextClass) return;
    setLoading(true);
    setError("");
    try {
      await apiRequest(API_ENDPOINTS.studentRequestEvaluationRetake, {
        method: "POST",
        body: JSON.stringify({
          studentPhoneNumber: phone,
          evaluationId: nextClass.id,
        }),
      });
      setRetakeRequestStatus("pending");
      setSuccess(
        "Retake request submitted. An admin must approve it before you can retake the test.",
      );
    } catch (err) {
      setError((err as ApiError).message || "Unable to submit retake request.");
    } finally {
      setLoading(false);
    }
  };

  const handleObjectiveAnswer = (
    questionId: string,
    optionId: string,
    answerType: "single" | "multiple",
  ) => {
    setObjectiveAnswers((previous) => {
      const selected = previous[questionId] || [];

      if (answerType === "single") {
        return {
          ...previous,
          [questionId]: [optionId],
        };
      }

      return {
        ...previous,
        [questionId]: selected.includes(optionId)
          ? selected.filter((id) => id !== optionId)
          : [...selected, optionId],
      };
    });
  };

  const submitEvaluation = async () => {
    if (!evaluation || !phone) return;

    setEvaluationSubmitting(true);
    setError("");

    try {
      const response = await apiRequest<{
        message: string;
        data: EvaluationResult;
      }>(API_ENDPOINTS.scoreClassEvaluation, {
        method: "POST",
        body: JSON.stringify({
          studentPhoneNumber: phone,
          evaluationId: evaluation.evaluation._id,

          objectiveAnswers: evaluation.objectiveQuestions.map((question) => ({
            questionId: question._id,
            selectedOptionIds: objectiveAnswers[question._id] || [],
          })),

          theoryAnswers: evaluation.theoryQuestions.map((question) => ({
            questionId: question._id,
            submittedAnswer: theoryAnswers[question._id] || "",
          })),
        }),
      });

      setEvaluationResult(response.data);

      if (response.data.passed) {
        await fetchNextClass(phone);
      }
    } catch (err) {
      setError((err as ApiError).message || "Unable to submit evaluation.");
    } finally {
      setEvaluationSubmitting(false);
    }
  };

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);

    setPhone("");
    setFirstname("");
    setLastname("");
    setAddress("");
    setDobMonth("");
    setDobDay("");

    setNextClass(null);
    setStudentRecord(null);
    setEvaluation(null);
    setEvaluationResult(null);

    setShowEvaluation(false);
    setCompletedMessage("");

    setError("");
    setSuccess("");

    setActiveView("next-class");
    setStage("phone");
  };

  // --------------------------------------------------
  // PROGRESS CALCULATIONS
  // --------------------------------------------------

  const completedCount = useMemo(
    () =>
      studentRecord?.curriculum.filter((item) => item.completed).length ?? 0,
    [studentRecord],
  );

  const totalCount = studentRecord?.curriculum.length ?? 0;

  const progressPercentage = totalCount
    ? Math.round((completedCount / totalCount) * 100)
    : 0;

  const answeredObjectiveCount = evaluation
    ? evaluation.objectiveQuestions.filter(
        (question) => (objectiveAnswers[question._id] || []).length > 0,
      ).length
    : 0;

  const answeredTheoryCount = evaluation
    ? evaluation.theoryQuestions.filter(
        (question) => !!theoryAnswers[question._id]?.trim(),
      ).length
    : 0;

  const totalQuestions = evaluation
    ? evaluation.objectiveQuestions.length + evaluation.theoryQuestions.length
    : 0;

  const answeredQuestions = answeredObjectiveCount + answeredTheoryCount;

  const evaluationProgress = totalQuestions
    ? Math.round((answeredQuestions / totalQuestions) * 100)
    : 0;

  const currentCurriculumIndex = useMemo(() => {
    const curriculum = studentRecord?.curriculum ?? [];

    if (!curriculum.length) return -1;

    // Find the last completed activity in curriculum order.
    let lastCompletedIndex = -1;

    curriculum.forEach((item, index) => {
      if (item.completed) {
        lastCompletedIndex = index;
      }
    });

    // Find the first incomplete activity after the last completed one.
    let nextIndex = curriculum.findIndex(
      (item, index) => index > lastCompletedIndex && !item.completed,
    );

    // If there is no incomplete activity after it, fall back
    // to the first incomplete activity in the curriculum.
    if (nextIndex === -1) {
      nextIndex = curriculum.findIndex((item) => !item.completed);
    }

    return nextIndex;
  }, [studentRecord]);

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#faf9f6] px-4 pb-16 pt-8 mt-18 sm:px-6 lg:px-8">
      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-orange-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-amber-100/40 blur-3xl" />

      <div className="relative mx-auto max-w-3xl">
        {/* HEADER */}

        <motion.header
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-9 flex items-center justify-between"
        >
          <div className="flex items-center gap-3 px-2">
            <motion.div
              whileHover={{ rotate: -5, scale: 1.05 }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-950 text-red-400 shadow-lg shadow-slate-900/10"
            >
              <GraduationCap size={26} />
            </motion.div>

            <div>
              <h1 className="text-lg font-black tracking-tight text-purple-950 sm:text-xl">
                Student Portal
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                Learning & attendance
              </p>
            </div>
          </div>

          {stage !== "phone" && (
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Log out</span>
            </motion.button>
          )}
        </motion.header>

        {/* FEEDBACK */}

        <Feedback
          error={error}
          success={success}
          onDismiss={() => {
            setError("");
            setSuccess("");
          }}
        />

        {/* GLOBAL LOADING */}

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              variants={pageVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex min-h-[420px] flex-col items-center justify-center text-center"
            >
              <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-100">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                >
                  <RefreshCw size={31} className="text-orange-600" />
                </motion.div>
              </div>

              <h2 className="mt-7 text-lg font-bold text-slate-900">
                Getting things ready...
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Retrieving your learning activity.
              </p>

              <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-slate-200">
                <motion.div
                  animate={{ x: ["-100%", "200%"] }}
                  transition={{
                    duration: 1.3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="h-full w-1/2 rounded-full bg-orange-600"
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="portal-content"
              variants={pageVariants}
              initial={shouldReduceMotion ? false : "hidden"}
              animate="visible"
              exit="exit"
            >
              {/* NAVIGATION */}

              {stage !== "phone" && (
                <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => {
                        setActiveView("next-class");
                        setShowEvaluation(false);
                        setError("");
                      }}
                      className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-3.5 text-xs font-bold transition ${
                        activeView === "next-class"
                          ? "text-white"
                          : "text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      {activeView === "next-class" && (
                        <motion.div
                          layoutId="active-tab"
                          className="absolute inset-0 rounded-xl bg-purple-950"
                          transition={spring}
                        />
                      )}

                      <BookOpen size={16} className="relative z-10" />
                      <span className="relative z-10">Next activity</span>
                    </button>

                    <button
                      onClick={fetchStudentRecord}
                      disabled={recordLoading}
                      className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-3.5 text-xs font-bold transition ${
                        activeView === "full-record"
                          ? "text-white"
                          : "text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      {activeView === "full-record" && (
                        <motion.div
                          layoutId="active-tab"
                          className="absolute inset-0 rounded-xl bg-slate-950"
                          transition={spring}
                        />
                      )}

                      {recordLoading ? (
                        <Spinner size={16} />
                      ) : (
                        <History size={16} className="relative z-10" />
                      )}

                      <span className="relative z-10">My learning record</span>
                    </button>
                  </div>
                </div>
              )}

              <AnimatePresence mode="wait">
                {/* -------------------------------- */}
                {/* PHONE LOGIN */}
                {/* -------------------------------- */}

                {activeView === "next-class" &&
                  !showEvaluation &&
                  stage === "phone" && (
                    <motion.div
                      key="phone"
                      variants={pageVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-900/[0.04]">
                        <div className="relative overflow-hidden bg-slate-950 px-6 py-10 text-white sm:px-10 sm:py-12">
                          <div className="absolute -right-10 -top-16 h-52 w-52 rounded-full border-[35px] border-orange-500/10" />

                          <div className="relative">
                            <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-700 text-white shadow-lg shadow-orange-500/20">
                              <GraduationCap size={30} />
                            </div>

                            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-red-700">
                              WELCOME BACK
                            </p>

                            <h2 className="mt-3 max-w-md text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                              Your learning journey starts here.
                            </h2>

                            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
                              Sign in with your registered phone number to
                              continue learning and keep your attendance up to
                              date.
                            </p>
                          </div>
                        </div>

                        <div className="p-6 sm:p-10">
                          <form
                            onSubmit={handlePhoneSubmit}
                            className="space-y-5"
                          >
                            <Field
                              label="Phone number"
                              value={phone}
                              onChange={setPhone}
                              placeholder="08025663899"
                              type="tel"
                            />

                            <PrimaryButton
                              type="submit"
                              disabled={!phone.trim()}
                            >
                              Continue
                              <ArrowRight size={18} />
                            </PrimaryButton>
                          </form>

                          <div className="mt-7 flex items-start gap-3 rounded-2xl bg-orange-50 p-4">
                            <LockKeyhole
                              size={19}
                              className="mt-0.5 shrink-0 text-orange-600"
                            />
                            <p className="text-xs leading-5 text-slate-500">
                              Your phone number connects you to your student
                              profile and learning history.
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                {/* -------------------------------- */}
                {/* SIGNUP */}
                {/* -------------------------------- */}

                {activeView === "next-class" &&
                  !showEvaluation &&
                  stage === "signup" && (
                    <motion.div
                      key="signup"
                      variants={pageVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <Panel>
                        <div className="mb-7 flex items-center gap-4">
                          <IconBox size="large">
                            <UserRound size={29} />
                          </IconBox>

                          <div>
                            <SectionLabel>NEW STUDENT</SectionLabel>
                            <h2 className="mt-1 text-2xl font-black text-slate-950">
                              Create your account
                            </h2>
                          </div>
                        </div>

                        <p className="mb-7 text-sm leading-6 text-slate-500">
                          Welcome! Complete the details below to create your
                          student profile.
                        </p>

                        <form onSubmit={handleSignup} className="space-y-5">
                          <div className="grid gap-5 sm:grid-cols-2">
                            <Field
                              label="First name"
                              value={firstname}
                              onChange={setFirstname}
                              placeholder="First name"
                            />

                            <Field
                              label="Last name"
                              value={lastname}
                              onChange={setLastname}
                              placeholder="Last name"
                            />
                          </div>

                          <Field label="Phone number" value={phone} readOnly />

                          <Field
                            label="Address or school"
                            value={address}
                            onChange={setAddress}
                            placeholder="Enter your address or school"
                          />

                          <Field
                            label="Status"
                            value={status}
                            onChange={setStatus}
                            placeholder="Student"
                          />

                          <div>
                            <label className="mb-2 block text-xs font-bold text-slate-700">
                              Date of birth (day & month)
                            </label>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <select
                                value={dobMonth}
                                onChange={(e) => setDobMonth(e.target.value)}
                                className="w-full rounded-2xl border border-slate-200 px-4 py-3.5 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 bg-white"
                              >
                                <option value="">Month</option>
                                {[...Array(12)]
                                  .map((_, i) => i + 1)
                                  .map((m) => (
                                    <option
                                      key={m}
                                      value={String(m).padStart(2, "0")}
                                    >
                                      {String(m).padStart(2, "0")}
                                    </option>
                                  ))}
                              </select>

                              <select
                                value={dobDay}
                                onChange={(e) => setDobDay(e.target.value)}
                                className="w-full rounded-2xl border border-slate-200 px-4 py-3.5 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 bg-white"
                              >
                                <option value="">Day</option>
                                {[...Array(31)]
                                  .map((_, i) => i + 1)
                                  .map((d) => (
                                    <option
                                      key={d}
                                      value={String(d).padStart(2, "0")}
                                    >
                                      {String(d).padStart(2, "0")}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </div>

                          <PrimaryButton
                            type="submit"
                            loading={loading}
                            disabled={
                              !firstname.trim() ||
                              !lastname.trim() ||
                              !address.trim() ||
                              !dobMonth ||
                              !dobDay
                            }
                          >
                            Create student account
                            <ArrowRight size={18} />
                          </PrimaryButton>
                        </form>

                        <button
                          onClick={() => {
                            setError("");
                            setStage("phone");
                          }}
                          className="mt-6 flex w-full items-center justify-center gap-2 text-xs font-bold text-slate-400 transition hover:text-orange-600"
                        >
                          <ArrowLeft size={15} />
                          Use another phone number
                        </button>
                      </Panel>
                    </motion.div>
                  )}

                {/* -------------------------------- */}
                {/* ATTENDANCE: TOPIC */}
                {/* -------------------------------- */}

                {activeView === "next-class" &&
                  !showEvaluation &&
                  stage === "attendance" &&
                  nextClass?.type === "topic" && (
                    <motion.div
                      key="topic"
                      variants={staggerContainer}
                      initial="hidden"
                      animate="visible"
                      className="space-y-5"
                    >
                      {/* FEATURE CARD */}

                      <motion.div
                        variants={staggerItem}
                        className="relative overflow-hidden rounded-[2rem] bg-purple-950 p-6 text-white shadow-xl shadow-slate-900/10 sm:p-9"
                      >
                        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[45px] border-white/[0.04]" />
                        <div className="absolute -bottom-24 -right-4 h-52 w-52 rounded-full bg-orange-500/10 blur-2xl" />

                        <div className="relative">
                          <div className="flex items-center justify-between">
                            <span className="rounded-full border border-white/10 bg-white/10 px-3 py-2 text-[10px] font-bold tracking-widest text-orange-300">
                              YOUR NEXT ACTIVITY
                            </span>

                            <BookOpen size={26} className="text-orange-400" />
                          </div>

                          {/* <SectionLabel>
                            <span className="text-orange-300">
                              LEARNING TOPIC
                            </span>
                          </SectionLabel> */}

                          <motion.h2
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15 }}
                            className="mt-3 max-w-xl text-3xl font-black leading-tight tracking-tight sm:text-4xl"
                          >
                            {nextClass.name}
                          </motion.h2>

                          <div className="mt-7 flex flex-wrap items-center gap-3">
                            <span className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-300">
                              <Clock size={15} className="text-orange-400" />
                              Position {nextClass.position}
                            </span>

                            <span className="rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-300">
                              {nextClass.class.title}
                            </span>
                          </div>
                        </div>
                      </motion.div>

                      {/* UPCOMING TOPICS SCROLLABLE LIST */}
                      {upcomingTopics.length > 0 && (
                        <Panel className="mb-4">
                          <div className="flex items-center justify-between mb-3">
                            <SectionLabel>UPCOMING TOPICS</SectionLabel>
                            <p className="text-xs text-slate-500">
                              Select any upcoming topic in your class
                            </p>
                          </div>
                          <div className="overflow-x-auto pb-2 scrollbar-hide">
                            <div className="flex gap-3 min-w-max">
                              {upcomingTopics.map((topic) => {
                                const isSelected = topic.id === nextClass?.id;

                                const statusStyles = {
                                  completed:
                                    "border-emerald-200 bg-emerald-50 text-emerald-700",
                                  current:
                                    "border-orange-300 bg-orange-50 text-orange-700",
                                  skipped:
                                    "border-amber-200 bg-amber-50 text-amber-700",
                                  upcoming:
                                    "border-slate-200 bg-white text-slate-600",
                                };

                                const statusLabels = {
                                  completed: "Completed",
                                  current: "Current",
                                  skipped: "Skipped",
                                  upcoming: "Upcoming",
                                };

                                return (
                                  <button
                                    key={topic.id}
                                    onClick={() => {
                                      setNextClass(topic);
                                      setSelectedTeacherId("");
                                    }}
                                    className={`flex flex-col items-center gap-2 rounded-2xl border px-4 py-3 text-sm transition min-w-[150px] ${
                                      isSelected
                                        ? "border-orange-500 ring-2 ring-orange-200"
                                        : "hover:border-orange-300"
                                    } ${statusStyles[topic.status]}`}
                                  >
                                    <span className="text-[10px] font-bold uppercase tracking-wider">
                                      {statusLabels[topic.status]}
                                    </span>

                                    <p className="font-medium text-center leading-5">
                                      {topic.name}
                                    </p>

                                    <p className="text-[10px] opacity-70 text-center">
                                      Position {topic.position} ·{" "}
                                      {topic.class.title}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </Panel>
                      )}

                      {/* CLASS INFORMATION */}

                      <Panel>
                        <div className="flex items-center gap-4">
                          <IconBox>
                            <GraduationCap size={25} />
                          </IconBox>

                          <div>
                            <SectionLabel>YOUR CLASS</SectionLabel>
                            <h3 className="mt-1 text-lg font-black text-slate-900">
                              {nextClass.class.title}
                            </h3>
                          </div>
                        </div>

                        <div className="my-6 border-t border-slate-100" />

                        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                          <Users size={18} className="text-orange-600" />
                          Class teachers
                        </div>

                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                          {nextClass.class.teachers?.length ? (
                            nextClass.class.teachers.map((teacher) => (
                              <motion.div
                                key={teacher._id}
                                whileHover={{ x: 4 }}
                                className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3"
                              >
                                {teacher.image ? (
                                  <img
                                    src={teacher.image}
                                    alt={teacher.name}
                                    className="h-11 w-11 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                                    <UserRound size={20} />
                                  </div>
                                )}

                                <span className="text-sm font-bold text-slate-700">
                                  {teacher.name}
                                </span>
                              </motion.div>
                            ))
                          ) : (
                            <p className="text-sm text-slate-400">
                              No teachers assigned.
                            </p>
                          )}
                        </div>
                      </Panel>

                      {/* ATTENDANCE CONFIRMATION */}

                      <Panel>
                        <div className="flex items-start gap-4">
                          <IconBox color="green">
                            <ClipboardCheck size={25} />
                          </IconBox>

                          <div>
                            <h3 className="font-black text-slate-900">
                              Record your attendance
                            </h3>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              Select the teacher who actually taught this topic.
                            </p>
                          </div>
                        </div>

                        <div className="mt-6">
                          <label className="mb-2 block text-xs font-bold text-slate-700">
                            Teacher
                          </label>

                          <p className="text-[10px] text-slate-400 mb-2">
                            Select the teacher who actually taught this topic. A
                            teacher outside your class may be selected in rare
                            cases.
                          </p>

                          <select
                            value={selectedTeacherId}
                            onChange={(e) =>
                              setSelectedTeacherId(e.target.value)
                            }
                            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
                          >
                            <option value="">Select the teacher</option>

                            {nextClass.class.teachers?.length ? (
                              <optgroup label="Class teachers">
                                {nextClass.class.teachers.map((teacher) => (
                                  <option key={teacher._id} value={teacher._id}>
                                    {teacher.name}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}

                            {allTeachers.length ? (
                              <optgroup label="Other teachers">
                                {allTeachers
                                  .filter(
                                    (t) =>
                                      !nextClass.class.teachers?.some(
                                        (ct) => ct._id === t._id,
                                      ),
                                  )
                                  .map((teacher) => (
                                    <option
                                      key={teacher._id}
                                      value={teacher._id}
                                    >
                                      {teacher.name}
                                    </option>
                                  ))}
                              </optgroup>
                            ) : null}
                          </select>
                        </div>

                        <PrimaryButton
                          onClick={handleAttendance}
                          loading={attendanceLoading}
                          disabled={!selectedTeacherId}
                          className="mt-5"
                        >
                          <Check size={18} />
                          Confirm attendance
                        </PrimaryButton>

                        <p className="mt-4 text-center text-[11px] text-slate-400">
                          Only confirm after attending this topic.
                        </p>
                      </Panel>
                    </motion.div>
                  )}

                {/* -------------------------------- */}
                {/* ATTENDANCE: EVALUATION */}
                {/* -------------------------------- */}

                {activeView === "next-class" &&
                  !showEvaluation &&
                  stage === "attendance" &&
                  nextClass?.type === "test" && (
                    <motion.div
                      key="test"
                      variants={pageVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <div className="overflow-hidden rounded-[2rem] bg-slate-950 p-7 text-white sm:p-10">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-white">
                          <BookMarked size={28} />
                        </div>

                        <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-orange-400">
                          CLASS EVALUATION
                        </p>

                        <h2 className="mt-3 text-3xl font-black leading-tight">
                          {nextClass.name}
                        </h2>

                        <p className="mt-3 text-sm text-slate-400">
                          {nextClass.class.title}
                        </p>

                        <div className="mt-7 flex items-center gap-2 text-xs text-slate-400">
                          <Clock size={15} />
                          Curriculum position {nextClass.position}
                        </div>
                      </div>

                      <Panel className="mt-5">
                        <div className="flex items-center gap-3">
                          <Trophy className="text-orange-600" size={23} />
                          <h3 className="font-black text-slate-900">
                            Ready to test your knowledge?
                          </h3>
                        </div>

                        <p className="mt-4 text-sm leading-7 text-slate-500">
                          Complete this assessment to advance to the next
                          curriculum activity. If you do not pass, you can
                          retake the evaluation.
                        </p>

                        <PrimaryButton
                          onClick={startEvaluation}
                          loading={evaluationLoading}
                          className="mt-6"
                        >
                          Start evaluation
                          <ArrowRight size={18} />
                        </PrimaryButton>
                      </Panel>
                    </motion.div>
                  )}

                {/* -------------------------------- */}
                {/* COMPLETED */}
                {/* -------------------------------- */}

                {activeView === "next-class" &&
                  !showEvaluation &&
                  stage === "completed" && (
                    <motion.div
                      key="completed"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={spring}
                    >
                      <div className="overflow-hidden rounded-[2rem] border border-orange-100 bg-white px-6 py-14 text-center shadow-xl shadow-orange-900/[0.03]">
                        <motion.div
                          initial={{ scale: 0, rotate: -30 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 200,
                            damping: 12,
                            delay: 0.15,
                          }}
                          className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-orange-100 text-orange-600"
                        >
                          <Trophy size={46} />
                        </motion.div>

                        <p className="mt-7 text-[10px] font-black uppercase tracking-[0.2em] text-orange-600">
                          MILESTONE ACHIEVED
                        </p>

                        <h2 className="mt-3 text-3xl font-black text-slate-950">
                          You're all caught up!
                        </h2>

                        <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-slate-500">
                          {completedMessage ||
                            "You have completed all available learning activities. Keep up the great work!"}
                        </p>

                        <PrimaryButton
                          onClick={() => fetchNextClass(phone)}
                          className="mx-auto mt-8 max-w-xs"
                        >
                          <RefreshCw size={17} />
                          Check for updates
                        </PrimaryButton>
                      </div>
                    </motion.div>
                  )}

                {/* -------------------------------- */}
                {/* FULL STUDENT RECORD */}
                {/* -------------------------------- */}

                {activeView === "full-record" && (
                  <motion.div
                    key="record"
                    variants={pageVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="space-y-5"
                  >
                    {recordLoading ? (
                      <EmptyState
                        icon={<Spinner size={27} />}
                        title="Loading your record"
                        description="Retrieving your learning history. Please wait."
                      />
                    ) : studentRecord ? (
                      <>
                        {/* PROFILE + PROGRESS */}

                        <Panel>
                          <SectionLabel>STUDENT PROFILE</SectionLabel>

                          <div className="mt-4 flex items-center gap-4">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-orange-400">
                              <UserRound size={27} />
                            </div>

                            <div className="min-w-0">
                              <h2 className="truncate text-xl font-black text-slate-950">
                                {studentRecord.student.firstname}{" "}
                                {studentRecord.student.lastname}
                              </h2>

                              <p className="mt-1 text-xs text-slate-400">
                                {studentRecord.student.phone}
                              </p>
                            </div>
                          </div>

                          <div className="mt-8 flex items-end justify-between">
                            <div>
                              <p className="text-sm font-black text-slate-900">
                                Overall progress
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {completedCount} of {totalCount} activities
                                completed
                              </p>
                            </div>

                            <motion.span
                              key={progressPercentage}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="text-3xl font-black text-orange-600"
                            >
                              {progressPercentage}%
                            </motion.span>
                          </div>

                          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{
                                width: `${progressPercentage}%`,
                              }}
                              transition={{
                                duration: 1,
                                ease: "easeOut",
                              }}
                              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
                            />
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-[10px] font-semibold text-slate-400">
                              LEARNING JOURNEY
                            </span>
                            <span className="text-[10px] font-bold text-slate-500">
                              {totalCount - completedCount} remaining
                            </span>
                          </div>
                        </Panel>

                        {/* CURRICULUM */}

                        <Panel>
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <SectionLabel>YOUR LEARNING JOURNEY</SectionLabel>

                              <h2 className="mt-2 text-xl font-black text-slate-950">
                                Curriculum history
                              </h2>

                              <p className="mt-1 text-xs text-slate-400">
                                Your topics and evaluations in order.
                              </p>
                            </div>

                            <IconBox>
                              <ChartNoAxesCombined size={24} />
                            </IconBox>
                          </div>

                          <div className="mt-7 space-y-4">
                            {studentRecord.curriculum.map((item, index) => {
                              const progressId = item.studentProgress?._id;

                              const isUpdating =
                                updatingProgress === progressId;

                              const teacher = item.studentProgress?.teacher;

                              const itemStatus = item.completed
                                ? "COMPLETED"
                                : index === currentCurriculumIndex
                                  ? "CURRENT"
                                  : index < currentCurriculumIndex
                                    ? "SKIPPED"
                                    : "UPCOMING";

                              const statusStyles = {
                                COMPLETED: "bg-orange-100 text-orange-800",
                                CURRENT: "bg-purple-100 text-purple-800",
                                SKIPPED: "bg-amber-100 text-amber-800",
                                UPCOMING: "bg-slate-100 text-slate-500",
                              };

                              return (
                                <motion.div
                                  key={`${item.type}-${item._id}`}
                                  initial={
                                    shouldReduceMotion
                                      ? false
                                      : { opacity: 0, x: -12 }
                                  }
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{
                                    delay: Math.min(index * 0.035, 0.4),
                                  }}
                                  whileHover={{ y: -2 }}
                                  className={`rounded-2xl border p-4 transition-colors ${
                                    item.completed
                                      ? "border-orange-100 bg-orange-50/40"
                                      : "border-slate-200 bg-white"
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <div
                                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                        item.completed
                                          ? "bg-orange-100 text-orange-700"
                                          : "bg-slate-100 text-slate-400"
                                      }`}
                                    >
                                      {item.completed ? (
                                        <CheckCircle2 size={21} />
                                      ) : (
                                        <span className="text-xs font-black">
                                          {index + 1}
                                        </span>
                                      )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                                          {item.type === "topic"
                                            ? "TOPIC"
                                            : "EVALUATION"}
                                        </span>

                                        <span
                                          className={`rounded-full px-2.5 py-1 text-[9px] font-black ${statusStyles[itemStatus]}`}
                                        >
                                          {itemStatus}
                                        </span>
                                      </div>

                                      <h3 className="mt-2 text-sm font-black leading-5 text-slate-900">
                                        {item.name}
                                      </h3>

                                      <p className="mt-1 text-xs text-slate-500">
                                        {item.class.title}
                                      </p>

                                      {item.studentProgress?.completedAt && (
                                        <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
                                          <CalendarDays size={13} />

                                          {new Date(
                                            item.studentProgress.completedAt,
                                          ).toLocaleDateString()}
                                        </div>
                                      )}

                                      {item.type === "topic" &&
                                        item.completed &&
                                        teacher && (
                                          <p className="mt-3 text-xs font-bold text-orange-700">
                                            Taught by: {teacher.name}
                                          </p>
                                        )}

                                      {item.type === "test" &&
                                        item.studentProgress &&
                                        item.studentProgress.evaluationScore !==
                                          undefined && (
                                          <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-[10px] font-bold text-slate-600">
                                            Score:{" "}
                                            {
                                              item.studentProgress
                                                .evaluationScore
                                            }
                                            % ·{" "}
                                            {item.studentProgress
                                              .evaluationPassed
                                              ? "Passed"
                                              : "Not passed"}
                                          </div>
                                        )}

                                      {/* EDIT TOPIC PROGRESS */}

                                      {item.type === "topic" && progressId && (
                                        <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
                                          <label
                                            htmlFor={`progress-${progressId}`}
                                            className="text-[11px] font-bold text-slate-500"
                                          >
                                            Mark as attended
                                          </label>

                                          <div className="flex items-center gap-2">
                                            {isUpdating && (
                                              <Spinner size={15} />
                                            )}

                                            <motion.input
                                              whileTap={{ scale: 0.9 }}
                                              id={`progress-${progressId}`}
                                              type="checkbox"
                                              checked={item.completed}
                                              disabled={!!updatingProgress}
                                              onChange={(e) =>
                                                handleProgressUpdate(
                                                  item,
                                                  e.target.checked,
                                                )
                                              }
                                              className="h-5 w-5 cursor-pointer accent-orange-600 disabled:cursor-not-allowed"
                                            />
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}

                            {!studentRecord.curriculum.length && (
                              <p className="py-10 text-center text-sm text-slate-400">
                                No curriculum activities are currently
                                available.
                              </p>
                            )}
                          </div>
                        </Panel>
                      </>
                    ) : (
                      <EmptyState
                        icon={<History size={28} />}
                        title="No record available"
                        description="Your learning record could not be retrieved."
                      />
                    )}
                  </motion.div>
                )}

                {/* -------------------------------- */}
                {/* EVALUATION */}
                {/* -------------------------------- */}

                {showEvaluation && evaluation && (
                  <motion.div
                    key="evaluation"
                    variants={pageVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="space-y-5"
                  >
                    {/* EVALUATION HEADER */}

                    <div className="overflow-hidden rounded-[2rem] bg-slate-950 p-6 text-white sm:p-9">
                      <div className="flex items-center justify-between">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500">
                          <ClipboardCheck size={25} />
                        </div>

                        <span className="rounded-full bg-white/10 px-3 py-2 text-[10px] font-bold text-orange-300">
                          ASSESSMENT
                        </span>
                      </div>

                      <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-orange-400">
                        CLASS EVALUATION
                      </p>

                      <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                        {evaluation.evaluation.title}
                      </h2>

                      <p className="mt-2 text-sm text-slate-400">
                        {evaluation.evaluation.class.title}
                      </p>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <span className="rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-300">
                          {evaluation.objectiveQuestions.length} Objective
                        </span>

                        <span className="rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-300">
                          {evaluation.theoryQuestions.length} Theory
                        </span>
                      </div>

                      {!evaluationResult && (
                        <div className="mt-7">
                          <div className="flex justify-between text-[10px] font-bold text-slate-400">
                            <span>QUESTIONS ANSWERED</span>
                            <span>
                              {answeredQuestions}/{totalQuestions}
                            </span>
                          </div>

                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                            <motion.div
                              animate={{
                                width: `${evaluationProgress}%`,
                              }}
                              transition={{ duration: 0.4 }}
                              className="h-full rounded-full bg-orange-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* EVALUATION RESULT */}

                    {evaluationResult ? (
                      <Panel className="py-10 text-center">
                        <motion.div
                          initial={{ scale: 0, rotate: -30 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={spring}
                          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-3xl ${
                            evaluationResult.passed
                              ? "bg-orange-100 text-orange-600"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {evaluationResult.passed ? (
                            <Trophy size={39} />
                          ) : (
                            <RotateCcw size={35} />
                          )}
                        </motion.div>

                        <p className="mt-7 text-[10px] font-black uppercase tracking-[0.2em] text-orange-600">
                          EVALUATION RESULT
                        </p>

                        <h2 className="mt-2 text-3xl font-black text-slate-950">
                          {evaluationResult.passed
                            ? "Congratulations!"
                            : "Keep practising!"}
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-slate-500">
                          {evaluationResult.passed
                            ? "You have successfully passed this evaluation."
                            : "You didn't reach the required pass mark. You can review and try again."}
                        </p>

                        <div className="mt-8 rounded-3xl bg-slate-50 p-7">
                          <SectionLabel>YOUR SCORE</SectionLabel>

                          <motion.p
                            initial={{ opacity: 0, scale: 0.7 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2, ...spring }}
                            className="mt-3 text-6xl font-black tracking-tight text-orange-600"
                          >
                            {evaluationResult.score.percentage}%
                          </motion.p>

                          <p className="mt-3 text-xs text-slate-400">
                            {evaluationResult.score.earned} /{" "}
                            {evaluationResult.score.maximum} marks
                          </p>
                        </div>

                        {/* QUESTION REVIEW */}
                        <div className="mt-8 rounded-3xl bg-slate-50 p-7">
                          <SectionLabel>QUESTION REVIEW</SectionLabel>

                          <p className="mt-2 text-xs text-slate-500">
                            See which questions you got right and which need
                            work. Answers are not revealed.
                          </p>

                          <div className="mt-5 space-y-3">
                            {evaluation.objectiveQuestions.map((question) => {
                              const result =
                                evaluationResult.questionResults.find(
                                  (r) =>
                                    r.questionId === question._id &&
                                    r.type === "objective",
                                ) ?? null;

                              const selectedOptionTexts = result
                                ? (result.selectedOptionIds
                                    ?.map(
                                      (id) =>
                                        question.options.find(
                                          (o) => o._id === id,
                                        )?.text,
                                    )
                                    .filter(Boolean) ?? [])
                                : [];

                              return (
                                <div
                                  key={question._id}
                                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 bg-white"
                                >
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-slate-800">
                                      {question.question}
                                    </p>
                                    <p className="text-[10px] text-slate-400">
                                      Objective · {result?.score ?? 0}/
                                      {result?.maxScore ?? 1} mark
                                    </p>
                                    {selectedOptionTexts.length ? (
                                      <p className="mt-1 text-xs text-slate-500">
                                        You selected:{" "}
                                        {selectedOptionTexts.join(", ")}
                                      </p>
                                    ) : (
                                      <p className="mt-1 text-xs text-slate-500">
                                        No selection
                                      </p>
                                    )}
                                  </div>
                                  <span
                                    className={`text-xs font-bold rounded-full px-2.5 py-0.5 ${
                                      result?.correct
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-red-50 text-red-600"
                                    }`}
                                  >
                                    {result?.correct ? "Correct" : "Incorrect"}
                                  </span>
                                </div>
                              );
                            })}

                            {evaluation.theoryQuestions.map((question) => {
                              const result =
                                evaluationResult.questionResults.find(
                                  (r) =>
                                    r.questionId === question._id &&
                                    r.type === "theory",
                                ) ?? null;

                              return (
                                <div
                                  key={question._id}
                                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 bg-white"
                                >
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-slate-800">
                                      {question.question}
                                    </p>
                                    <p className="text-[10px] text-slate-400">
                                      Theory · {result?.score ?? 0}/
                                      {result?.maxScore ?? 2} marks
                                    </p>
                                    {result?.submittedAnswer ? (
                                      <p className="mt-1 text-xs text-slate-500">
                                        Your answer: {result.submittedAnswer}
                                      </p>
                                    ) : (
                                      <p className="mt-1 text-xs text-slate-500">
                                        No answer
                                      </p>
                                    )}
                                  </div>
                                  <span
                                    className={`text-xs font-bold rounded-full px-2.5 py-0.5 ${
                                      result?.correct
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-red-50 text-red-600"
                                    }`}
                                  >
                                    {result?.correct ? "Correct" : "Incorrect"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {evaluationResult.passed ? (
                          <PrimaryButton
                            onClick={() => {
                              setShowEvaluation(false);
                              setEvaluation(null);
                              setEvaluationResult(null);
                              setActiveView("next-class");
                            }}
                            className="mt-7"
                          >
                            Continue to next activity
                            <ArrowRight size={18} />
                          </PrimaryButton>
                        ) : (
                          <PrimaryButton
                            onClick={() => {
                              if (retakeRequestStatus === "approved") {
                                startEvaluation();
                              } else {
                                requestEvaluationRetake();
                              }
                            }}
                            loading={
                              loading &&
                              (retakeRequestStatus === null ||
                                retakeRequestStatus === "pending")
                            }
                            disabled={
                              retakeRequestStatus === "pending" ||
                              retakeRequestStatus === "rejected"
                            }
                            className="mt-7"
                          >
                            {retakeRequestStatus === "pending"
                              ? "Retake request pending admin approval"
                              : retakeRequestStatus === "rejected"
                                ? "Retake request was rejected"
                                : retakeRequestStatus === "approved"
                                  ? "Start retake"
                                  : "Request retake"}
                            <RefreshCw size={17} />
                          </PrimaryButton>
                        )}
                      </Panel>
                    ) : (
                      <>
                        {/* OBJECTIVE QUESTIONS */}

                        {evaluation.objectiveQuestions.map(
                          (question, index) => (
                            <Panel key={question._id}>
                              <div className="flex items-center justify-between gap-3">
                                <SectionLabel>
                                  OBJECTIVE QUESTION {index + 1}
                                </SectionLabel>

                                <span
                                  className={`rounded-full px-3 py-1.5 text-[9px] font-black ${
                                    question.answerType === "single"
                                      ? "bg-orange-50 text-orange-700"
                                      : "bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  {question.answerType === "single"
                                    ? "SELECT ONE"
                                    : "SELECT ALL"}
                                </span>
                              </div>

                              <h3 className="mt-4 text-base font-black leading-7 text-slate-900">
                                {question.question}
                              </h3>

                              <div className="mt-5 space-y-3">
                                {question.options.map((option) => {
                                  const selected = (
                                    objectiveAnswers[question._id] || []
                                  ).includes(option._id);

                                  return (
                                    <motion.label
                                      key={option._id}
                                      whileHover={{ x: 3 }}
                                      whileTap={{ scale: 0.99 }}
                                      className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm transition-all ${
                                        selected
                                          ? "border-orange-500 bg-orange-50 text-slate-900 shadow-sm"
                                          : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50/30"
                                      }`}
                                    >
                                      <input
                                        type={
                                          question.answerType === "single"
                                            ? "radio"
                                            : "checkbox"
                                        }
                                        name={`question-${question._id}`}
                                        checked={selected}
                                        onChange={() =>
                                          handleObjectiveAnswer(
                                            question._id,
                                            option._id,
                                            question.answerType,
                                          )
                                        }
                                        className="h-4 w-4 shrink-0 accent-orange-600"
                                      />

                                      <span className="flex-1 font-medium leading-6">
                                        {option.text}
                                      </span>

                                      <AnimatePresence>
                                        {selected && (
                                          <motion.span
                                            initial={{
                                              opacity: 0,
                                              scale: 0.5,
                                            }}
                                            animate={{
                                              opacity: 1,
                                              scale: 1,
                                            }}
                                            exit={{
                                              opacity: 0,
                                              scale: 0.5,
                                            }}
                                            className="text-orange-600"
                                          >
                                            <CheckCircle2 size={18} />
                                          </motion.span>
                                        )}
                                      </AnimatePresence>
                                    </motion.label>
                                  );
                                })}
                              </div>
                            </Panel>
                          ),
                        )}

                        {/* THEORY QUESTIONS */}

                        {evaluation.theoryQuestions.map((question, index) => (
                          <Panel key={question._id}>
                            <SectionLabel>
                              THEORY QUESTION {index + 1}
                            </SectionLabel>

                            <h3 className="mt-4 text-base font-black leading-7 text-slate-900">
                              {question.question}
                            </h3>

                            <textarea
                              value={theoryAnswers[question._id] || ""}
                              onChange={(e) =>
                                setTheoryAnswers((previous) => ({
                                  ...previous,
                                  [question._id]: e.target.value,
                                }))
                              }
                              rows={6}
                              placeholder="Write your answer here..."
                              className="mt-5 w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                            />
                          </Panel>
                        ))}

                        {/* SUBMIT */}

                        <div className="rounded-3xl border border-orange-100 bg-orange-50/70 p-5">
                          <div className="flex items-start gap-3">
                            <Sparkles
                              size={20}
                              className="mt-0.5 shrink-0 text-orange-600"
                            />

                            <div>
                              <h3 className="text-sm font-black text-slate-900">
                                Ready to submit?
                              </h3>

                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                You have answered {answeredQuestions} of{" "}
                                {totalQuestions} questions.
                              </p>
                            </div>
                          </div>

                          <PrimaryButton
                            onClick={submitEvaluation}
                            loading={evaluationSubmitting}
                            className="mt-5"
                          >
                            <CheckCircle2 size={18} />
                            Submit evaluation
                          </PrimaryButton>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FOOTER */}

        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-14 text-center"
        >
          <div className="mx-auto mb-4 h-px max-w-xs bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

          <div className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-wide text-slate-400">
            <GraduationCap size={15} />
            STUDENT LEARNING & ATTENDANCE PORTAL
          </div>

          <p className="mt-2 text-[10px] text-slate-300">
            Keep learning. Keep growing.
          </p>
        </motion.footer>
      </div>
    </main>
  );
}
