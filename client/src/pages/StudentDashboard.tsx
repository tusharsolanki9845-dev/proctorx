import { useAuth } from "@/_core/hooks/useAuth";
import { FocusStatusIndicator } from "@/components/FocusStatusIndicator";
import { DeviceCompatibilityIndicator } from "@/components/DeviceCompatibilityIndicator";
import { MicrophoneStatusIndicator } from "@/components/MicrophoneStatusIndicator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { CalendarClock, ChevronRight, ClipboardCheck, FileText, Pencil, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

function formatDate(value: Date | null) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "Available now";
}

export default function StudentDashboard() {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const overview = trpc.proctorx.student.overview.useQuery(undefined, { enabled: Boolean(user) });
  const startAttempt = trpc.proctorx.student.startAttempt.useMutation({
    onSuccess: result => setLocation(`/exam/${result.attemptId}`),
    onError: error => toast.error(error.message),
  });

  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [attemptFilter, setAttemptFilter] = useState<"all" | "in_progress" | "completed">("all");

  const saveProfile = trpc.proctorx.profile.save.useMutation({
    onSuccess: () => {
      toast.success("Candidate profile updated.");
      setEditingProfile(false);
      overview.refetch();
    },
    onError: error => toast.error(error.message),
  });

  useEffect(() => {
    const prof = overview.data?.profile;
    if (!prof) return;
    setFullName(prof.fullName ?? user?.name ?? "");
    setCollegeName(prof.collegeName ?? "");
    setRollNumber(prof.rollNumber ?? "");
  }, [overview.data?.profile, user?.name]);

  if (loading) return <div className="grid min-h-screen place-items-center tech-label">Opening candidate workspace…</div>;
  if (!user) {
    return (
      <div className="grid-backdrop grid min-h-screen place-items-center p-6">
        <div className="hud-panel max-w-md p-8 text-center">
          <UserRound className="mx-auto h-10 w-10 text-cyan-300" />
          <h1 className="mt-5 font-display text-3xl font-bold">Candidate access</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Sign in to access your exam schedule, attempts, and results.</p>
          <Button onClick={() => setLocation("/signin")} className="neon-button mt-7 w-full bg-pink-400 text-slate-950 hover:bg-pink-300">
            Sign in securely
          </Button>
        </div>
      </div>
    );
  }

  const data = overview.data;
  const allAttempts = data?.attempts ?? [];
  const completed = allAttempts.filter(attempt => attempt.status !== "in_progress");
  const filteredAttempts = allAttempts.filter(attempt => {
    if (attemptFilter === "in_progress") return attempt.status === "in_progress";
    if (attemptFilter === "completed") return attempt.status !== "in_progress";
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-cyan-200/10 bg-[#080916]/85 backdrop-blur">
        <div className="container flex items-center justify-between py-4">
          <button onClick={() => setLocation("/")} className="font-display font-bold">
            PROCTOR<span className="text-pink-400">X</span>
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{user.name ?? "Candidate"}</span>
            <Button size="sm" variant="outline" onClick={() => setLocation("/")} className="border-cyan-200/25 bg-transparent text-cyan-100">
              Exit workspace
            </Button>
          </div>
        </div>
      </header>
      <main className="container py-8 sm:py-12">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="tech-label">Candidate workspace / {user.role === "admin" ? "administrator preview" : "student"}</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Assessment dashboard</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your schedule, completed attempts, and result availability in one place.</p>
          </div>
          <div className="flex flex-wrap items-end justify-start gap-3 md:justify-end">
            <FocusStatusIndicator />
            <MicrophoneStatusIndicator />
            <DeviceCompatibilityIndicator />
            <Button onClick={() => setLocation("/reports")} variant="outline" className="border-pink-400/35 bg-pink-400/10 text-pink-100 hover:bg-pink-400/20">
              <FileText className="mr-1 h-4 w-4" />Report library
            </Button>
            <div className="hud-panel p-3 text-left sm:text-right">
              <p className="tech-label text-[0.55rem]">Profile integrity</p>
              <p className="mt-1 text-sm">{data?.profile?.rollNumber ? "Profile verified" : "Complete profile before your first attempt"}</p>
            </div>
          </div>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-3">
          <Metric icon={CalendarClock} label="Available exams" value={String(data?.availableExams.length ?? 0)} />
          <Metric icon={ClipboardCheck} label="Completed attempts" value={String(completed.length)} />
          <Metric icon={FileText} label="Results released" value={String(completed.filter(attempt => attempt.releaseResultsImmediately).length)} />
        </div>

        <section className="mt-10 grid gap-6 xl:grid-cols-[1.4fr_.6fr]">
          <div className="hud-panel p-5 sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="tech-label">Exam queue</p>
                <h2 className="mt-1 font-display text-xl font-semibold">Upcoming &amp; active exams</h2>
              </div>
              <CalendarClock className="h-5 w-5 text-cyan-300" />
            </div>
            <div className="mt-6 divide-y divide-cyan-200/10">
              {overview.isLoading ? (
                <p className="py-7 text-sm text-muted-foreground">Loading your assessment schedule…</p>
              ) : data?.availableExams.length ? (
                data.availableExams.map(exam => {
                  const policy = exam.proctoringConfig as Record<string, unknown> | null;
                  const strictFocusPolicy = policy?.immediateSubmitOnFocusLoss !== false;
                  const audioMonitoring = policy?.audioMonitoringEnabled === true;
                  const strictAudioPolicy = audioMonitoring && policy?.immediateSubmitOnAudioActivity === true;
                  return (
                    <div key={exam.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-display font-semibold">{exam.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{exam.description ?? "Timed multiple-choice assessment"}</p>
                        <p className={`mt-2 text-xs leading-5 ${strictFocusPolicy ? "text-pink-100" : "text-cyan-100"}`}>
                          Integrity notice: {strictFocusPolicy
                            ? "after device setup, moving browser focus away from the assessment or minimizing the window immediately submits the attempt for review."
                            : "focus changes may be recorded for administrator review; this assessment does not use immediate focus-loss submission."} This is an assessment-control rule, not a misconduct decision.
                        </p>
                        <p className={`mt-2 text-xs leading-5 ${audioMonitoring && strictAudioPolicy ? "text-pink-100" : "text-cyan-100"}`}>
                          Microphone notice: {audioMonitoring ? (
                            <>
                              this assessment offers a candidate-initiated local microphone level check. No audio, transcript, voice sample, or speaker identity is retained.{" "}
                              {strictAudioPolicy ? "Configured sustained audio activity can automatically submit the attempt for human review." : "Configured sustained audio activity is recorded for administrator review only."}
                            </>
                          ) : "microphone monitoring is disabled for this assessment. ProctorX will not request microphone permission or monitor sound for this attempt."}
                        </p>
                        <p className="mt-2 tech-label text-[0.54rem]">{Math.round(exam.durationSeconds / 60)} minutes · {formatDate(exam.startsAt)}</p>
                      </div>
                      <Button disabled={startAttempt.isPending} onClick={() => startAttempt.mutate({ examId: exam.id })} className="bg-cyan-300 text-slate-950 hover:bg-cyan-200">
                        Begin check <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  );
                })
              ) : (
                <EmptyState label="No assessments are currently available." copy="When an administrator publishes an exam for your scheduled window, it will appear here." />
              )}
            </div>
          </div>

          <div className="hud-panel p-5 sm:p-7">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="tech-label">Candidate profile</p>
                <h2 className="mt-1 font-display text-xl font-semibold">Identity record</h2>
              </div>
              <Button size="sm" variant="outline" onClick={() => setEditingProfile(v => !v)} className="border-cyan-200/25 bg-transparent text-cyan-100">
                <Pencil className="mr-1 h-3.5 w-3.5" /> {editingProfile ? "Cancel" : "Edit"}
              </Button>
            </div>
            {editingProfile ? (
              <div className="mt-5 space-y-3">
                <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Full name" className="border-cyan-200/25 bg-black/25" />
                <Input value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="College / institution" className="border-cyan-200/25 bg-black/25" />
                <Input value={rollNumber} onChange={e => setRollNumber(e.target.value)} placeholder="Roll number" className="border-cyan-200/25 bg-black/25" />
                <Button
                  disabled={saveProfile.isPending || fullName.trim().length < 2}
                  onClick={() => saveProfile.mutate({ fullName: fullName.trim(), collegeName: collegeName.trim() || null, rollNumber: rollNumber.trim() || null })}
                  className="w-full bg-cyan-300 text-slate-950 hover:bg-cyan-200"
                >
                  {saveProfile.isPending ? "Saving…" : "Save profile"}
                </Button>
              </div>
            ) : (
              <div className="mt-6 space-y-4 text-sm">
                <Detail label="Name" value={data?.profile?.fullName ?? user.name ?? "Not provided"} />
                <Detail label="Institution" value={data?.profile?.collegeName ?? "Not provided"} />
                <Detail label="Roll number" value={data?.profile?.rollNumber ?? "Not provided"} />
              </div>
            )}
            <p className="mt-7 border-t border-cyan-200/10 pt-5 text-xs leading-5 text-muted-foreground">
              Profile details identify your assessment attempts and PDF integrity reports.
            </p>
          </div>
        </section>

        <section className="hud-panel mt-6 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="tech-label">Attempt archive</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Completed &amp; in-progress attempts</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["all", "in_progress", "completed"] as const).map(filter => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setAttemptFilter(filter)}
                  className={`border px-3 py-1.5 text-xs ${attemptFilter === filter ? "border-cyan-300/60 bg-cyan-300/15 text-cyan-100" : "border-cyan-200/15 text-muted-foreground"}`}
                >
                  {filter === "all" ? "All" : filter === "in_progress" ? "In progress" : "Completed"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="border-b border-cyan-200/15 text-xs text-muted-foreground">
                <tr>
                  <th className="pb-3 font-medium">Exam</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Score</th>
                  <th className="pb-3 font-medium">Submission</th>
                  <th className="pb-3" />
                </tr>
              </thead>
              <tbody>
                {filteredAttempts.length ? (
                  filteredAttempts.map(attempt => (
                    <tr key={attempt.id} className="border-b border-cyan-200/10">
                      <td className="py-4 font-medium">{attempt.examTitle}</td>
                      <td className="py-4">
                        <span className="border border-cyan-200/20 bg-cyan-300/5 px-2 py-1 text-xs text-cyan-100">
                          {attempt.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-4">{attempt.score === null ? "Pending" : `${attempt.score} / ${attempt.maxScore}`}</td>
                      <td className="py-4 text-muted-foreground">{attempt.submissionReason?.replace("_", " ") ?? "In progress"}</td>
                      <td className="py-4 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setLocation(attempt.status === "in_progress" ? `/exam/${attempt.id}` : `/result/${attempt.id}`)}
                          className="text-pink-300 hover:text-pink-200"
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">No attempts match this filter.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof CalendarClock; label: string; value: string }) {
  return (
    <div className="hud-panel p-5">
      <Icon className="h-5 w-5 text-pink-300" />
      <p className="mt-5 font-display text-3xl font-bold text-cyan-100">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="tech-label text-[0.53rem]">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}

function EmptyState({ label, copy }: { label: string; copy: string }) {
  return (
    <div className="py-8">
      <p className="font-medium">{label}</p>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{copy}</p>
    </div>
  );
}
