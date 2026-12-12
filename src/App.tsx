import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { FeatureFlagProvider } from './context/FeatureFlagContext';
import { ToastProvider } from './context/ToastContext';
import {
  AdminRoute,
  ProtectedRoute,
  PublicAdminRoute,
  PublicAuthRoute,
} from './components/auth/RouteGuards';
import { FeatureGate } from './components/common/FeatureGate';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminDataPage } from './pages/admin/AdminDataPage';
import { AdminProjectVerificationPage } from './pages/admin/AdminProjectVerificationPage';
import { AdminAiManagementPage } from './pages/admin/AdminAiManagementPage';
import { AdminFeatureControlPage } from './pages/admin/AdminFeatureControlPage';
import { AdminAnnouncementsPage } from './pages/admin/AdminAnnouncementsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminDatabaseOverviewPage } from './pages/admin/AdminDatabaseOverviewPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { OverviewPage } from './pages/dashboard/OverviewPage';
import { ResumeAnalyzerPage } from './pages/dashboard/ResumeAnalyzerPage';
import { JobRecommendationsPage } from './pages/dashboard/JobRecommendationsPage';
import { SkillGapPage } from './pages/dashboard/SkillGapPage';
import { RoadmapPage } from './pages/dashboard/RoadmapPage';
import { WeeklyAssessmentsPage } from './pages/dashboard/WeeklyAssessmentsPage';
import { ProjectsPage } from './pages/dashboard/ProjectsPage';
import { MockInterviewPage } from './pages/dashboard/MockInterviewPage';
import { LiveCameraInterviewPage } from './pages/dashboard/LiveCameraInterviewPage';
import { InterviewHistoryPage } from './pages/dashboard/InterviewHistoryPage';
import { SkillTrackingPage } from './pages/dashboard/SkillTrackingPage';
import { ResumeBuilderPage } from './pages/dashboard/ResumeBuilderPage';
import { ProgressTrackerPage } from './pages/dashboard/ProgressTrackerPage';
import { ProfilePage } from './pages/dashboard/ProfilePage';
import { ModulePreviewPage } from './pages/dashboard/ModulePreviewPage';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <FeatureFlagProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />

                <Route
                  path="/login"
                  element={
                    <PublicAuthRoute>
                      <LoginPage />
                    </PublicAuthRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicAuthRoute>
                      <RegisterPage />
                    </PublicAuthRoute>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <PublicAuthRoute>
                      <ForgotPasswordPage />
                    </PublicAuthRoute>
                  }
                />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                <Route
                  path="/admin/login"
                  element={
                    <PublicAdminRoute>
                      <AdminLoginPage />
                    </PublicAdminRoute>
                  }
                />

                {/* Super Admin Control Center */}
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="users" element={<AdminUsersPage title="Student & User Management" />} />
                  <Route
                    path="recruiters"
                    element={<AdminUsersPage defaultRoleFilter="recruiter" title="Recruiter Profiles" />}
                  />
                  <Route
                    path="resumes"
                    element={
                      <AdminDataPage
                        title="Resumes & Analysis Results"
                        subtitle="Inspect uploaded resume metadata and ATS analysis results."
                        tabs={[
                          {
                            key: 'resumes',
                            label: 'Resumes',
                            table: 'resumes',
                            hidePrivateFileUrl: true,
                            columns: [
                              { key: 'file_name', label: 'File Name' },
                              { key: 'extracted_name', label: 'Candidate' },
                              { key: 'ats_score', label: 'ATS Score' },
                              { key: 'created_at', label: 'Uploaded' },
                            ],
                          },
                          {
                            key: 'analysis',
                            label: 'Resume Analysis Results',
                            table: 'resumes',
                            hidePrivateFileUrl: true,
                            columns: [
                              { key: 'extracted_name', label: 'Candidate' },
                              { key: 'ats_score', label: 'Score' },
                              { key: 'strengths', label: 'Strengths' },
                              { key: 'missing_skills', label: 'Missing Skills' },
                            ],
                          },
                        ]}
                      />
                    }
                  />
                  <Route
                    path="skills"
                    element={
                      <AdminDataPage
                        title="Skills & Skill Gap Analysis"
                        subtitle="Review extracted skills, verified skills, and gap analysis."
                        tabs={[
                          {
                            key: 'skills',
                            label: 'Skills',
                            table: 'skills',
                            columns: [
                              { key: 'name', label: 'Skill' },
                              { key: 'proficiency', label: 'Proficiency' },
                              { key: 'category', label: 'Category' },
                              { key: 'source', label: 'Source' },
                            ],
                          },
                          {
                            key: 'gap',
                            label: 'Skill Gap Analysis',
                            table: 'skill_gap_analysis',
                            columns: [
                              { key: 'readiness_match_pct', label: 'Match %' },
                              { key: 'strong_skills', label: 'Strong' },
                              { key: 'missing_skills', label: 'Missing' },
                              { key: 'created_at', label: 'Analyzed' },
                            ],
                          },
                          {
                            key: 'verified',
                            label: 'Verified Skills',
                            table: 'verified_skills',
                            columns: [
                              { key: 'skill_name', label: 'Skill' },
                              { key: 'verified_by', label: 'Verified By' },
                              { key: 'verified_at', label: 'Verified At' },
                            ],
                          },
                        ]}
                      />
                    }
                  />
                  <Route
                    path="roadmaps"
                    element={
                      <AdminDataPage
                        title="Career Roadmaps & Progress"
                        subtitle="Inspect personalized 5-week roadmaps, tasks, and career progress."
                        tabs={[
                          {
                            key: 'roadmaps',
                            label: 'Career Roadmaps',
                            table: 'learning_roadmaps',
                            columns: [
                              { key: 'title', label: 'Roadmap' },
                              { key: 'total_weeks', label: 'Weeks' },
                              { key: 'status', label: 'Status' },
                              { key: 'created_at', label: 'Created' },
                            ],
                          },
                          {
                            key: 'tasks',
                            label: 'Roadmap Tasks',
                            table: 'roadmap_tasks',
                            columns: [
                              { key: 'week_number', label: 'Week' },
                              { key: 'day_label', label: 'Day' },
                              { key: 'title', label: 'Task' },
                              { key: 'is_completed', label: 'Completed' },
                            ],
                          },
                          {
                            key: 'progress',
                            label: 'Career Progress',
                            table: 'career_progress',
                            columns: [
                              { key: 'career_readiness_score', label: 'Readiness' },
                              { key: 'resume_score', label: 'Resume' },
                              { key: 'verified_skills_count', label: 'Verified Skills' },
                              { key: 'interview_avg_score', label: 'Interview Avg' },
                            ],
                          },
                        ]}
                      />
                    }
                  />
                  <Route
                    path="interviews"
                    element={
                      <AdminDataPage
                        title="Mock Interviews & Results"
                        subtitle="Review mock interview sessions and evaluated answer scores."
                        tabs={[
                          {
                            key: 'interviews',
                            label: 'Mock Interviews',
                            table: 'mock_interviews',
                            columns: [
                              { key: 'interview_type', label: 'Type' },
                              { key: 'target_company', label: 'Company' },
                              { key: 'target_role', label: 'Role' },
                              { key: 'overall_score', label: 'Score' },
                              { key: 'status', label: 'Status' },
                            ],
                          },
                          {
                            key: 'answers',
                            label: 'Interview Results',
                            table: 'interview_answers',
                            columns: [
                              { key: 'score', label: 'Score' },
                              { key: 'feedback', label: 'Feedback' },
                              { key: 'created_at', label: 'Submitted' },
                            ],
                          },
                        ]}
                      />
                    }
                  />
                  <Route path="projects" element={<AdminProjectVerificationPage />} />
                  <Route path="ai" element={<AdminAiManagementPage />} />
                  <Route path="features" element={<AdminFeatureControlPage />} />
                  <Route path="announcements" element={<AdminAnnouncementsPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="database" element={<AdminDatabaseOverviewPage />} />
                  <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                {/* Student & Recruiter Dashboard */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <FeatureGate featureKey="student_dashboard" featureName="Student Dashboard">
                        <DashboardLayout />
                      </FeatureGate>
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<OverviewPage />} />
                  <Route
                    path="resume-analyzer"
                    element={
                      <FeatureGate featureKey="ai_resume_analyzer" featureName="AI Resume Analyzer">
                        <ResumeAnalyzerPage />
                      </FeatureGate>
                    }
                  />
                  <Route path="job-recommendations" element={<JobRecommendationsPage />} />
                  <Route
                    path="company-role"
                    element={
                      <FeatureGate featureKey="skill_gap_analyzer" featureName="Skill Gap Analyzer">
                        <SkillGapPage />
                      </FeatureGate>
                    }
                  />
                  <Route
                    path="skill-gap"
                    element={
                      <FeatureGate featureKey="skill_gap_analyzer" featureName="Skill Gap Analyzer">
                        <SkillGapPage />
                      </FeatureGate>
                    }
                  />
                  <Route
                    path="roadmap"
                    element={
                      <FeatureGate featureKey="career_roadmap" featureName="Career Roadmap">
                        <RoadmapPage />
                      </FeatureGate>
                    }
                  />
                  <Route
                    path="assessments"
                    element={
                      <FeatureGate featureKey="career_roadmap" featureName="Weekly Assessments">
                        <WeeklyAssessmentsPage />
                      </FeatureGate>
                    }
                  />
                  <Route
                    path="projects"
                    element={
                      <FeatureGate featureKey="project_verification" featureName="Project Verification">
                        <ProjectsPage />
                      </FeatureGate>
                    }
                  />
                  <Route
                    path="mock-interview"
                    element={
                      <FeatureGate featureKey="ai_mock_interview" featureName="AI Mock Interview">
                        <MockInterviewPage />
                      </FeatureGate>
                    }
                  />
                  <Route
                    path="live-interview"
                    element={
                      <FeatureGate featureKey="ai_mock_interview" featureName="Live Camera Interview">
                        <LiveCameraInterviewPage />
                      </FeatureGate>
                    }
                  />
                  <Route path="interview-history" element={<InterviewHistoryPage />} />
                  <Route path="skills" element={<SkillTrackingPage />} />
                  <Route path="resume-builder" element={<ResumeBuilderPage />} />
                  <Route path="resume-versions" element={<ResumeBuilderPage />} />
                  <Route path="resume-update" element={<ResumeBuilderPage />} />
                  <Route path="progress" element={<ProgressTrackerPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route
                    path="recruiter"
                    element={
                      <FeatureGate featureKey="recruiter_dashboard" featureName="Recruiter Dashboard">
                        <ModulePreviewPage
                          title="Company / Recruiter Dashboard"
                          phase="Phase 9"
                          description="Authorized recruiter portal to search candidates, filter by verified skills or job role, and review verified projects and interview readiness."
                          highlights={[
                            'Recruiter Role Authorization',
                            'Skill & Job Role Filtering',
                            'Verified Skills & Project View',
                            'Privacy-Protected Student Data',
                          ]}
                        />
                      </FeatureGate>
                    }
                  />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </FeatureFlagProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
