"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  LogOut,
  Loader2,
  LockKeyhole,
  Phone,
  RefreshCw,
  UserRound,
  Users,
} from "lucide-react";
import { API_ENDPOINTS, apiRequest } from "@/lib/api";

const STORAGE_KEY = "attendance_student_phone";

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
}
interface ProgressResponse {
  data: ProgressItem | { type: "completed"; message: string };
}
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
  score: { earned: number; maximum: number; percentage: number };
  passed: boolean;
  studentProgress: {
    _id: string;
    completed: boolean;
    evaluationPassed: boolean;
    evaluationScore: number;
  };
}
type Stage = "phone" | "signup" | "attendance" | "completed";

const inputClass =
  "w-full rounded-xl border border-purple-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-purple-500 focus:ring-2 focus:ring-purple-100";
const primaryButton =
  "flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-4 text-sm font-semibold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50";
const panel =
  "rounded-2xl border border-purple-100 bg-white p-6 shadow-sm sm:p-8";

export default function AttendancePage() {
  const [stage, setStage] = useState<Stage>("phone");
  const [phone, setPhone] = useState("");
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [address, setAddress] = useState("");
  const [dob, setDob] = useState("");
  const [status, setStatus] = useState("Student");

  const [nextClass, setNextClass] = useState<ProgressItem | null>(null);
  const [completedMessage, setCompletedMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeView, setActiveView] = useState<"next-class" | "full-record">(
    "next-class",
  );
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
  const [objectiveAnswers, setObjectiveAnswers] = useState<
    Record<string, string[]>
  >({});
  const [theoryAnswers, setTheoryAnswers] = useState<Record<string, string>>(
    {},
  );
  const [evaluationResult, setEvaluationResult] =
    useState<EvaluationResult | null>(null);

  const fetchNextClass = useCallback(async (studentPhone: string) => {
    setLoading(true);
    setError("");
    setSuccess("");
    setSelectedTeacherId("");
    try {
      const response = await apiRequest<ProgressResponse>(
        API_ENDPOINTS.getNextClass,
        {
          method: "POST",
          body: JSON.stringify({ phone: studentPhone }),
        },
      );
      if (response.data.type === "completed") {
        setNextClass(null);
        setCompletedMessage(response.data.message);
        setStage("completed");
      } else {
        setNextClass(response.data as ProgressItem);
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

  useEffect(() => {
    const savedPhone = localStorage.getItem(STORAGE_KEY);
    if (savedPhone) {
      setPhone(savedPhone);
      void fetchNextClass(savedPhone);
    }
  }, [fetchNextClass]);

  const handlePhoneSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = phone.trim();
    if (!cleaned) return setError("Please enter your phone number.");
    setPhone(cleaned);
    await fetchNextClass(cleaned);
  };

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
          dob,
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

  const handleAttendance = async () => {
    if (!nextClass || nextClass.type !== "topic" || !phone) return;
    if (!selectedTeacherId) {
      setError(
        "Select the teacher who took this topic before confirming attendance.",
      );
      return;
    }
    setAttendanceLoading(true);
    setError("");
    try {
      await apiRequest(API_ENDPOINTS.createProgress, {
        method: "POST",
        body: JSON.stringify({
          studentPhoneNumber: phone,
          itemId: nextClass.id,
          completed: true,
          teacherId: selectedTeacherId,
        }),
      });
      setSuccess("Attendance recorded successfully.");
      await fetchNextClass(phone);
    } catch (err) {
      setError((err as ApiError).message || "Unable to record attendance.");
    } finally {
      setAttendanceLoading(false);
    }
  };

  const fetchStudentRecord = async () => {
    if (!phone) return;
    setRecordLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ studentPhoneNumber: phone });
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

  const handleProgressUpdate = async (
    item: CurriculumItem,
    completed: boolean,
  ) => {
    const progressId = item.studentProgress?._id;
    if (!progressId) {
      setError("This activity has no existing attendance record to update.");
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
      if (response.data.matchedCount !== 1)
        throw new Error("Attendance record could not be updated.");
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

  const startEvaluation = async () => {
    if (!nextClass || nextClass.type !== "test") return;
    setEvaluationLoading(true);
    setError("");
    try {
      const response = await apiRequest<EvaluationResponse>(
        `${API_ENDPOINTS.getClassEvaluation}?evaluationId=${encodeURIComponent(nextClass.id)}`,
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
      setShowEvaluation(true);
    } catch (err) {
      setError((err as ApiError).message || "Unable to load evaluation.");
    } finally {
      setEvaluationLoading(false);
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
        // Refresh next item now; keep the result visible until Continue is clicked.
        await fetchNextClass(phone);
      }
    } catch (err) {
      setError((err as ApiError).message || "Unable to submit evaluation.");
    } finally {
      setEvaluationSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setPhone("");
    setFirstname("");
    setLastname("");
    setAddress("");
    setDob("");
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

  const completedCount = useMemo(
    () =>
      studentRecord?.curriculum.filter((item) => item.completed).length ?? 0,
    [studentRecord],
  );
  const totalCount = studentRecord?.curriculum.length ?? 0;
  const progressPercentage = totalCount
    ? Math.round((completedCount / totalCount) * 100)
    : 0;

  return (
    <main className="mt-18 min-h-screen bg-gradient-to-br from-purple-50 via-white to-amber-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-800 text-white shadow-sm">
              <GraduationCap size={25} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-purple-950">
                Student Attendance
              </h1>
              <p className="text-xs text-slate-500">Learning progress portal</p>
            </div>
          </div>
          {stage !== "phone" && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-purple-50"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          )}
        </header>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        {success && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
            <Loader2 className="mb-4 animate-spin text-purple-700" size={34} />
            <p className="font-medium text-slate-700">
              Retrieving your learning activity...
            </p>
            <p className="mt-1 text-sm text-slate-400">Please wait a moment.</p>
          </div>
        ) : (
          <>
            {stage !== "phone" && (
              <nav className="mb-6 flex gap-2 rounded-xl border border-purple-100 bg-white p-2">
                <button
                  onClick={() => {
                    setActiveView("next-class");
                    setShowEvaluation(false);
                    setError("");
                  }}
                  className={`flex-1 rounded-lg px-3 py-3 text-sm font-semibold ${activeView === "next-class" ? "bg-purple-800 text-white" : "text-slate-500 hover:bg-purple-50"}`}
                >
                  Next class
                </button>
                <button
                  onClick={fetchStudentRecord}
                  className={`flex-1 rounded-lg px-3 py-3 text-sm font-semibold ${activeView === "full-record" ? "bg-purple-800 text-white" : "text-slate-500 hover:bg-purple-50"}`}
                >
                  My learning record
                </button>
              </nav>
            )}

            {activeView === "next-class" && !showEvaluation && (
              <>
                {stage === "phone" && (
                  <section className={panel}>
                    <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-800">
                      <Phone size={27} />
                    </div>
                    <p className="mb-2 text-sm font-semibold text-red-600">
                      WELCOME
                    </p>
                    <h2 className="text-2xl font-bold text-purple-950 sm:text-3xl">
                      Let's find your next class.
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      Enter your registered phone number to retrieve your next
                      learning activity and record your attendance.
                    </p>
                    <form
                      onSubmit={handlePhoneSubmit}
                      className="mt-8 space-y-5"
                    >
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Phone number
                        </label>
                        <div className="flex items-center rounded-xl border border-purple-200 px-4 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-100">
                          <Phone size={18} className="text-slate-400" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="08025663899"
                            className="w-full bg-transparent px-3 py-4 text-sm outline-none"
                            required
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={!phone.trim()}
                        className={primaryButton}
                      >
                        Find my next class <ArrowRight size={18} />
                      </button>
                    </form>
                    <div className="mt-7 flex items-start gap-3 rounded-xl bg-purple-50 p-4">
                      <LockKeyhole
                        size={18}
                        className="mt-0.5 text-purple-600"
                      />
                      <p className="text-xs leading-5 text-slate-500">
                        Your phone number identifies your student record and
                        connects your learning progress.
                      </p>
                    </div>
                  </section>
                )}

                {stage === "signup" && (
                  <section className={panel}>
                    <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-800">
                      <UserRound size={27} />
                    </div>
                    <p className="mb-2 text-sm font-semibold text-red-600">
                      NEW STUDENT
                    </p>
                    <h2 className="text-2xl font-bold text-purple-950 sm:text-3xl">
                      Let's get you registered.
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      Complete your details to create your student account.
                    </p>
                    <form onSubmit={handleSignup} className="mt-8 space-y-5">
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-sm font-medium text-slate-700">
                            First name
                          </label>
                          <input
                            value={firstname}
                            onChange={(e) => setFirstname(e.target.value)}
                            className={inputClass}
                            required
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-medium text-slate-700">
                            Last name
                          </label>
                          <input
                            value={lastname}
                            onChange={(e) => setLastname(e.target.value)}
                            className={inputClass}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Phone number
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          readOnly
                          className={`${inputClass} bg-purple-50`}
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Address or school
                        </label>
                        <input
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className={inputClass}
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Status
                        </label>
                        <input
                          value={status}
                          onChange={(e) => setStatus(e.target.value)}
                          className={inputClass}
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Date of birth
                        </label>
                        <input
                          type="date"
                          value={dob}
                          max={new Date().toISOString().slice(0, 10)}
                          onChange={(e) => setDob(e.target.value)}
                          className={inputClass}
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={
                          !firstname.trim() ||
                          !lastname.trim() ||
                          !address.trim() ||
                          !dob ||
                          loading
                        }
                        className={primaryButton}
                      >
                        Create account <ArrowRight size={18} />
                      </button>
                    </form>
                    <button
                      onClick={() => {
                        setError("");
                        setStage("phone");
                      }}
                      className="mt-5 w-full text-center text-sm font-medium text-slate-500 hover:text-purple-700"
                    >
                      Use a different phone number
                    </button>
                  </section>
                )}

                {stage === "attendance" &&
                  nextClass &&
                  (nextClass.type === "topic" ? (
                    <section className="space-y-5">
                      <div className="rounded-2xl bg-purple-800 p-6 text-white sm:p-8">
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
                            YOUR NEXT ACTIVITY
                          </span>
                          <BookOpen size={23} className="text-amber-300" />
                        </div>
                        <p className="mt-8 text-sm text-amber-200">
                          LEARNING TOPIC
                        </p>
                        <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                          {nextClass.name}
                        </h2>
                        <div className="mt-5 flex items-center gap-2 text-sm text-purple-100">
                          <Clock size={16} /> Curriculum position{" "}
                          {nextClass.position}
                        </div>
                      </div>

                      <div className={panel}>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          CLASS INFORMATION
                        </p>
                        <div className="mt-4 flex items-start gap-4">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-800">
                            <GraduationCap size={22} />
                          </div>
                          <div>
                            <h3 className="font-semibold text-slate-900">
                              {nextClass.class.title}
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                              Your assigned class
                            </p>
                          </div>
                        </div>
                        <div className="my-6 border-t border-purple-100" />
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                          <Users size={17} /> Class teachers
                        </div>
                        <div className="mt-4 space-y-3">
                          {nextClass.class.teachers?.length ? (
                            nextClass.class.teachers.map((teacher) => (
                              <div
                                key={teacher._id}
                                className="flex items-center gap-3"
                              >
                                {teacher.image ? (
                                  <img
                                    src={teacher.image}
                                    alt={teacher.name}
                                    className="h-10 w-10 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-50 text-purple-600">
                                    <UserRound size={19} />
                                  </div>
                                )}
                                <span className="text-sm font-medium text-slate-700">
                                  {teacher.name}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-slate-400">
                              No teachers assigned.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className={panel}>
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                            <CheckCircle2 size={22} />
                          </div>
                          <div>
                            <h3 className="font-semibold text-slate-900">
                              Who took this topic?
                            </h3>
                            <p className="mt-1 text-sm leading-5 text-slate-500">
                              Select the teacher who actually taught this topic.
                              This will be saved with your attendance record.
                            </p>
                          </div>
                        </div>
                        <label className="mb-2 mt-5 block text-sm font-medium text-slate-700">
                          Teacher
                        </label>
                        <select
                          value={selectedTeacherId}
                          onChange={(e) => setSelectedTeacherId(e.target.value)}
                          className={inputClass}
                          required
                        >
                          <option value="">Select the teacher</option>
                          {nextClass.class.teachers?.map((teacher) => (
                            <option key={teacher._id} value={teacher._id}>
                              {teacher.name}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={handleAttendance}
                          disabled={attendanceLoading || !selectedTeacherId}
                          className={`${primaryButton} mt-5`}
                        >
                          {attendanceLoading ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <Check size={18} />
                          )}
                          {attendanceLoading
                            ? "Recording attendance..."
                            : "Confirm attendance"}
                        </button>
                        <p className="mt-3 text-center text-xs text-slate-400">
                          Only confirm after attending the topic.
                        </p>
                      </div>
                    </section>
                  ) : (
                    <section className={panel}>
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <BookOpen size={23} />
                      </div>
                      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-red-600">
                        CLASS EVALUATION
                      </p>
                      <h2 className="mt-2 text-2xl font-bold text-purple-950">
                        {nextClass.name}
                      </h2>
                      <p className="mt-2 text-sm text-slate-500">
                        {nextClass.class.title} · Curriculum position{" "}
                        {nextClass.position}
                      </p>
                      <p className="mt-4 text-sm leading-6 text-slate-600">
                        Complete this assessment to advance to the next
                        curriculum activity. If you do not pass, you can retake
                        it.
                      </p>
                      <button
                        onClick={startEvaluation}
                        disabled={evaluationLoading}
                        className={`${primaryButton} mt-6`}
                      >
                        {evaluationLoading ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <ArrowRight size={18} />
                        )}{" "}
                        Start evaluation
                      </button>
                    </section>
                  ))}

                {stage === "completed" && (
                  <section className={`${panel} py-12 text-center`}>
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <CheckCircle2 size={42} />
                    </div>
                    <h2 className="mt-6 text-2xl font-bold text-purple-950">
                      You're all caught up!
                    </h2>
                    <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
                      {completedMessage ||
                        "You have completed all available learning activities."}
                    </p>
                    <button
                      onClick={() => fetchNextClass(phone)}
                      className="mt-8 inline-flex items-center gap-2 rounded-xl border border-purple-200 px-5 py-3 text-sm font-semibold text-purple-800 hover:bg-purple-50"
                    >
                      <RefreshCw size={16} /> Check again
                    </button>
                  </section>
                )}
              </>
            )}

            {activeView === "full-record" && (
              <section className="space-y-5">
                {recordLoading ? (
                  <div className="flex min-h-[250px] flex-col items-center justify-center">
                    <Loader2
                      className="animate-spin text-purple-700"
                      size={32}
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Retrieving your learning record...
                    </p>
                  </div>
                ) : studentRecord ? (
                  <>
                    <div className={panel}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        STUDENT PROFILE
                      </p>
                      <h2 className="mt-2 text-xl font-bold text-purple-950">
                        {studentRecord.student.firstname}{" "}
                        {studentRecord.student.lastname}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {studentRecord.student.phone}
                      </p>
                      <div className="mt-6 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-700">
                            Overall progress
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {completedCount} of {totalCount} activities
                            completed
                          </p>
                        </div>
                        <span className="text-xl font-bold text-purple-800">
                          {progressPercentage}%
                        </span>
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-purple-100">
                        <div
                          className="h-full rounded-full bg-purple-700 transition-all"
                          style={{ width: `${progressPercentage}%` }}
                        />
                      </div>
                    </div>
                    <div className={panel}>
                      <h2 className="text-lg font-bold text-purple-950">
                        Curriculum history
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Your topics and evaluations in curriculum order.
                      </p>
                      <div className="mt-6 space-y-4">
                        {studentRecord.curriculum.map((item, index) => {
                          const progressId = item.studentProgress?._id;
                          const isUpdating = updatingProgress === progressId;
                          const teacher = item.studentProgress?.teacher;
                          return (
                            <div
                              key={`${item.type}-${item._id}`}
                              className="rounded-xl border border-purple-100 p-4"
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${item.completed ? "bg-amber-100 text-amber-700" : "bg-purple-50 text-purple-400"}`}
                                >
                                  {item.completed ? (
                                    <CheckCircle2 size={19} />
                                  ) : (
                                    <span className="text-xs font-semibold">
                                      {index + 1}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                      {item.type === "topic"
                                        ? "TOPIC"
                                        : "EVALUATION"}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-1 text-[10px] font-semibold ${item.completed ? "bg-amber-100 text-amber-800" : "bg-purple-50 text-purple-700"}`}
                                    >
                                      {item.completed
                                        ? "Completed"
                                        : "Upcoming"}
                                    </span>
                                  </div>
                                  <h3 className="mt-2 text-sm font-semibold text-slate-900">
                                    {item.name}
                                  </h3>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {item.class.title}
                                  </p>
                                  {item.studentProgress?.completedAt && (
                                    <p className="mt-2 text-xs text-slate-400">
                                      Completed on{" "}
                                      {new Date(
                                        item.studentProgress.completedAt,
                                      ).toLocaleDateString()}
                                    </p>
                                  )}
                                  {item.type === "topic" &&
                                    item.completed &&
                                    teacher && (
                                      <p className="mt-2 text-xs font-medium text-purple-700">
                                        Taught by: {teacher.name}
                                      </p>
                                    )}
                                  {item.type === "test" &&
                                    item.studentProgress &&
                                    item.studentProgress.evaluationScore !==
                                      undefined && (
                                      <p className="mt-2 text-xs text-purple-700">
                                        Latest score:{" "}
                                        {item.studentProgress.evaluationScore}%
                                        ·{" "}
                                        {item.studentProgress.evaluationPassed
                                          ? "Passed"
                                          : "Not passed"}
                                      </p>
                                    )}
                                  {item.type === "topic" && progressId && (
                                    <div className="mt-4 flex items-center justify-between border-t border-purple-50 pt-3">
                                      <label
                                        htmlFor={`progress-${progressId}`}
                                        className="text-xs font-medium text-slate-600"
                                      >
                                        Mark as attended
                                      </label>
                                      <div className="flex items-center gap-2">
                                        {isUpdating && (
                                          <Loader2
                                            size={15}
                                            className="animate-spin text-purple-700"
                                          />
                                        )}
                                        <input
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
                                          className="h-5 w-5 cursor-pointer accent-purple-700 disabled:cursor-not-allowed"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {!studentRecord.curriculum.length && (
                          <p className="py-10 text-center text-sm text-slate-400">
                            No curriculum activities are currently available.
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </section>
            )}

            {showEvaluation && evaluation && (
              <section className="space-y-5">
                <div className="rounded-2xl bg-purple-800 p-6 text-white">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                    CLASS EVALUATION
                  </p>
                  <h2 className="mt-2 text-2xl font-bold">
                    {evaluation.evaluation.title}
                  </h2>
                  <p className="mt-2 text-sm text-purple-100">
                    {evaluation.evaluation.class.title}
                  </p>
                  <div className="mt-5 flex gap-5 text-sm text-purple-100">
                    <span>
                      {evaluation.objectiveQuestions.length} Objective
                    </span>
                    <span>{evaluation.theoryQuestions.length} Theory</span>
                  </div>
                </div>
                {evaluationResult ? (
                  <div className={`${panel} text-center`}>
                    <div
                      className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${evaluationResult.passed ? "bg-amber-100 text-amber-700" : "bg-red-50 text-red-600"}`}
                    >
                      {evaluationResult.passed ? (
                        <CheckCircle2 size={35} />
                      ) : (
                        <RefreshCw size={35} />
                      )}
                    </div>
                    <h2 className="mt-5 text-2xl font-bold text-purple-950">
                      {evaluationResult.passed
                        ? "Congratulations!"
                        : "Keep practising!"}
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      {evaluationResult.passed
                        ? "You passed this evaluation."
                        : "You didn't reach the required pass mark. You can try again."}
                    </p>
                    <div className="mt-7 rounded-xl bg-purple-50 p-5">
                      <p className="text-sm text-slate-500">Your score</p>
                      <p className="mt-1 text-4xl font-bold text-purple-800">
                        {evaluationResult.score.percentage}%
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {evaluationResult.score.earned} /{" "}
                        {evaluationResult.score.maximum} marks
                      </p>
                    </div>
                    {evaluationResult.passed ? (
                      <button
                        onClick={() => {
                          setShowEvaluation(false);
                          setEvaluation(null);
                          setEvaluationResult(null);
                          setActiveView("next-class");
                        }}
                        className={`${primaryButton} mt-6`}
                      >
                        Continue to next class <ArrowRight size={18} />
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setEvaluationResult(null);
                          setObjectiveAnswers({});
                          setTheoryAnswers({});
                        }}
                        className={`${primaryButton} mt-6`}
                      >
                        Retake evaluation <RefreshCw size={18} />
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {evaluation.objectiveQuestions.map((question, index) => (
                      <div key={question._id} className={panel}>
                        <p className="text-xs font-semibold text-red-600">
                          OBJECTIVE QUESTION {index + 1}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold leading-6 text-slate-900">
                            {question.question}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                              question.answerType === "single"
                                ? "bg-purple-50 text-purple-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {question.answerType === "single"
                              ? "Select one answer"
                              : "Select all that apply"}
                          </span>
                        </div>

                        <div className="mt-4 space-y-3">
                          {question.options.map((option) => {
                            const selected = (
                              objectiveAnswers[question._id] || []
                            ).includes(option._id);

                            return (
                              <label
                                key={option._id}
                                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition ${
                                  selected
                                    ? "border-purple-500 bg-purple-50"
                                    : "border-purple-100 hover:bg-purple-50/50"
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
                                  className="h-4 w-4 accent-purple-700"
                                />

                                <span>{option.text}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {evaluation.theoryQuestions.map((question, index) => (
                      <div key={question._id} className={panel}>
                        <p className="text-xs font-semibold text-red-600">
                          THEORY QUESTION {index + 1}
                        </p>
                        <h3 className="mt-3 font-semibold leading-6 text-slate-900">
                          {question.question}
                        </h3>
                        <textarea
                          value={theoryAnswers[question._id] || ""}
                          onChange={(e) =>
                            setTheoryAnswers((prev) => ({
                              ...prev,
                              [question._id]: e.target.value,
                            }))
                          }
                          rows={5}
                          placeholder="Enter your answer..."
                          className={`${inputClass} mt-4 resize-y`}
                        />
                      </div>
                    ))}
                    <button
                      onClick={submitEvaluation}
                      disabled={evaluationSubmitting}
                      className={primaryButton}
                    >
                      {evaluationSubmitting && (
                        <Loader2 size={18} className="animate-spin" />
                      )}
                      {evaluationSubmitting
                        ? "Submitting evaluation..."
                        : "Submit evaluation"}
                    </button>
                  </>
                )}
              </section>
            )}
          </>
        )}

        <footer className="mt-10 text-center text-xs text-slate-400">
          Student Learning & Attendance Portal
        </footer>
      </div>
    </main>
  );
}
