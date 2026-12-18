import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import AuthPage from "./pages/AuthPage";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

const AdminWorkspace = lazy(() => import("./pages/AdminWorkspace"));
const AttemptReview = lazy(() => import("./pages/AttemptReview"));
const AccountHelp = lazy(() => import("./pages/AccountHelp"));
const Downloads = lazy(() => import("./pages/Downloads"));
const ExamConsole = lazy(() => import("./pages/ExamConsole"));
const IdentityDirectory = lazy(() => import("./pages/IdentityDirectory"));
const ResultPage = lazy(() => import("./pages/ResultPage"));
const ReportLibrary = lazy(() => import("./pages/ReportLibrary"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const StudentSignUp = lazy(() => import("./pages/StudentSignUp"));
const SupportDesk = lazy(() => import("./pages/SupportDesk"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));

function RouteFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#05060b] p-6">
      <div className="hud-panel w-full max-w-md space-y-4 p-8 text-center">
        <div className="mx-auto h-2 w-24 animate-pulse rounded-full bg-cyan-300/40" />
        <p className="tech-label">Initializing workspace module…</p>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Switch><Route path="/" component={Home} /><Route path="/downloads" component={Downloads} /><Route path="/signin" component={AuthPage} /><Route path="/signup" component={StudentSignUp} /><Route path="/account-help" component={AccountHelp} /><Route path="/verify-email" component={VerifyEmail} /><Route path="/reset-password" component={ResetPassword} /><Route path="/dashboard" component={StudentDashboard} /><Route path="/reports" component={ReportLibrary} /><Route path="/exam/:attemptId" component={ExamConsole} /><Route path="/result/:attemptId" component={ResultPage} /><Route path="/admin/attempt/:attemptId" component={AttemptReview} /><Route path="/admin/support" component={SupportDesk} /><Route path="/admin/identities" component={IdentityDirectory} /><Route path="/admin/results" component={AdminWorkspace} /><Route path="/admin" component={AdminWorkspace} /><Route path="/404" component={NotFound} /><Route component={NotFound} /></Switch>
    </Suspense>
  );
}
export default function App() { return <ErrorBoundary><ThemeProvider defaultTheme="dark"><TooltipProvider><Toaster theme="dark" richColors /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>; }
