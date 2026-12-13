export type UserRole = 'student' | 'recruiter' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deleted';

export interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status?: AccountStatus;
  suspended_at?: string | null;
  suspended_reason?: string | null;
  deleted_at?: string | null;
  last_active_at?: string | null;
  is_super_admin?: boolean;
  branch: string | null;
  semester: string | null;
  target_company: string | null;
  target_role: string | null;
  recruiter_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeatureFlagRow {
  id: string;
  feature_key: string;
  label: string;
  description: string;
  enabled: boolean;
  maintenance_mode: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiSettingRow {
  id: string;
  feature_key: string;
  label: string;
  enabled: boolean;
  model_name: string;
  daily_limit: number;
  prompt_version: string;
  total_requests: number;
  total_errors: number;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  target_audience: 'all' | 'students' | 'recruiters';
  status: 'draft' | 'published' | 'scheduled';
  scheduled_for: string | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string | null;
  announcement_id: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_by: string | null;
  created_at: string;
}

export interface PlatformSettingsRow {
  id: string;
  platform_name: string;
  tagline: string;
  maintenance_mode: boolean;
  registration_enabled: boolean;
  support_email: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRow {
  id: string;
  admin_id: string | null;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string | null;
  result: 'success' | 'failure';
  details: Record<string, unknown>;
  created_at: string;
}

export interface ResumeRow {
  id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  extracted_name: string | null;
  education: string | null;
  experience: string | null;
  certifications: string[];
  projects_summary: string[];
  skills?: string[];
  soft_skills?: string[];
  ats_score: number | null;
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  suggestions: string[];
  created_at: string;
  updated_at: string;
}

export interface SkillRow {
  id: string;
  user_id: string;
  name: string;
  proficiency: number;
  target_proficiency?: number;
  improvement_pct?: number;
  last_assessed_at?: string | null;
  category: 'strong' | 'basic' | 'missing' | 'recommended';
  source: 'resume' | 'manual' | 'verified';
  created_at: string;
  updated_at: string;
}

export interface JobRecommendationRow {
  id: string;
  user_id: string;
  resume_id: string | null;
  job_role: string;
  match_percentage: number;
  available_skills: string[];
  missing_skills: string[];
  resume_evidence: string[];
  reasoning: string;
  next_steps: string[];
  created_at: string;
  updated_at: string;
}

export interface RoadmapWeekRow {
  id: string;
  roadmap_id: string;
  user_id: string;
  week_number: number;
  title: string;
  objectives: string[];
  daily_classes: Array<{
    day: string;
    title: string;
    summary: string;
    explanation?: string;
    materials?: string[];
    examples?: string[];
    exercise?: string;
    resources?: Array<{ label: string; url: string }>;
  }>;
  ai_lesson: string;
  topics: string[];
  coding_assignments: string[];
  resources: Array<{ label: string; url: string }>;
  mini_project: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklyAssessmentRow {
  id: string;
  roadmap_id: string;
  user_id: string;
  week_number: number;
  title: string;
  questions: Array<{
    id: string;
    type: 'mcq' | 'technical' | 'practical' | 'scenario';
    question: string;
    options?: string[];
  }>;
  created_at: string;
  updated_at: string;
}

export interface AssessmentAttemptRow {
  id: string;
  assessment_id: string;
  user_id: string;
  answers: Record<string, string>;
  score: number;
  evaluations: Array<{
    question_id: string;
    score: number;
    correct_answer: string;
    explanation: string;
  }>;
  weak_areas: string[];
  suggestions: string[];
  created_at: string;
}

export interface SkillEvidenceRow {
  id: string;
  user_id: string;
  skill_name: string;
  evidence_type: 'resume' | 'assessment' | 'project' | 'interview';
  score: number | null;
  notes: string | null;
  created_at: string;
}

export interface ResumeBuilderContent {
  full_name: string;
  email: string;
  summary: string;
  education: string;
  technical_skills: string[];
  soft_skills: string[];
  experience: string;
  projects: string[];
  certifications: string[];
  achievements: string[];
}

export interface ResumeVersionRow {
  id: string;
  user_id: string;
  version_number: number;
  change_summary: string;
  content: ResumeBuilderContent;
  previous_content: ResumeBuilderContent | null;
  created_at: string;
}

export interface ResumeSuggestionRow {
  id: string;
  user_id: string;
  section: string;
  original_text: string | null;
  suggested_text: string;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface JobRoleRow {
  id: string;
  user_id: string;
  company_name: string;
  role_title: string;
  is_custom: boolean;
  required_skills: Record<string, number>;
  created_at: string;
  updated_at: string;
}

export interface SkillGapAnalysisRow {
  id: string;
  user_id: string;
  job_role_id: string | null;
  strong_skills: string[];
  basic_skills: string[];
  missing_skills: string[];
  recommended_skills: string[];
  readiness_match_pct: number;
  created_at: string;
  updated_at: string;
}

export interface LearningRoadmapRow {
  id: string;
  user_id: string;
  job_role_id: string | null;
  title: string;
  total_weeks: number;
  status: 'active' | 'completed' | 'archived';
  unlocked_week?: number;
  completed_weeks?: number[];
  is_completed?: boolean;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoadmapTaskRow {
  id: string;
  roadmap_id: string;
  user_id: string;
  week_number: number;
  day_label: string;
  title: string;
  topic: string | null;
  resource_url: string | null;
  practical_exercise: string | null;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  roadmap_id: string | null;
  week_number: number;
  title: string;
  description: string;
  requirements: string[];
  target_skills: string[];
  created_at: string;
  updated_at: string;
}

export interface ProjectSubmissionRow {
  id: string;
  project_id: string;
  user_id: string;
  github_url: string;
  file_path: string | null;
  status: 'pending' | 'verified' | 'needs_revision';
  ai_feedback: string | null;
  strengths: string[];
  missing_requirements: string[];
  suggestions: string[];
  created_at: string;
  updated_at: string;
}

export interface VerifiedSkillRow {
  id: string;
  user_id: string;
  skill_name: string;
  project_submission_id: string | null;
  verified_by: string;
  verified_at: string;
  created_at: string;
  updated_at: string;
}

export interface MockInterviewRow {
  id: string;
  user_id: string;
  interview_type: 'technical' | 'hr' | 'company_specific' | 'role_specific';
  target_company: string | null;
  target_role: string | null;
  overall_score: number | null;
  status: 'in_progress' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface InterviewQuestionRow {
  id: string;
  interview_id: string;
  user_id: string;
  question_order: number;
  question_text: string;
  created_at: string;
  updated_at: string;
}

export interface InterviewAnswerRow {
  id: string;
  question_id: string;
  interview_id: string;
  user_id: string;
  answer_text: string;
  score: number | null;
  feedback: string | null;
  suggested_answer: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareerProgressRow {
  id: string;
  user_id: string;
  career_readiness_score: number;
  previous_readiness_score?: number;
  readiness_history?: Array<{ date: string; score: number; label: string }>;
  resume_score: number;
  total_skills: number;
  verified_skills_count: number;
  completed_projects_count: number;
  interview_avg_score: number;
  created_at: string;
  updated_at: string;
}

export interface CertificateRow {
  id: string;
  user_id: string;
  roadmap_id: string | null;
  certificate_code: string;
  student_name: string;
  course_title: string;
  readiness_score: number;
  issued_at: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & { id: string; full_name: string; email: string };
        Update: Partial<Omit<ProfileRow, 'id' | 'created_at'>>;
      };
      resumes: {
        Row: ResumeRow;
        Insert: Partial<ResumeRow> & { user_id: string; file_name: string; file_path: string };
        Update: Partial<Omit<ResumeRow, 'id' | 'user_id' | 'created_at'>>;
      };
      skills: {
        Row: SkillRow;
        Insert: Partial<SkillRow> & { user_id: string; name: string };
        Update: Partial<Omit<SkillRow, 'id' | 'user_id' | 'created_at'>>;
      };
      job_roles: {
        Row: JobRoleRow;
        Insert: Partial<JobRoleRow> & { user_id: string; company_name: string; role_title: string };
        Update: Partial<Omit<JobRoleRow, 'id' | 'user_id' | 'created_at'>>;
      };
      skill_gap_analysis: {
        Row: SkillGapAnalysisRow;
        Insert: Partial<SkillGapAnalysisRow> & { user_id: string };
        Update: Partial<Omit<SkillGapAnalysisRow, 'id' | 'user_id' | 'created_at'>>;
      };
      learning_roadmaps: {
        Row: LearningRoadmapRow;
        Insert: Partial<LearningRoadmapRow> & { user_id: string; title: string };
        Update: Partial<Omit<LearningRoadmapRow, 'id' | 'user_id' | 'created_at'>>;
      };
      roadmap_tasks: {
        Row: RoadmapTaskRow;
        Insert: Partial<RoadmapTaskRow> & {
          roadmap_id: string;
          user_id: string;
          week_number: number;
          day_label: string;
          title: string;
        };
        Update: Partial<Omit<RoadmapTaskRow, 'id' | 'user_id' | 'created_at'>>;
      };
      projects: {
        Row: ProjectRow;
        Insert: Partial<ProjectRow> & {
          user_id: string;
          week_number: number;
          title: string;
          description: string;
        };
        Update: Partial<Omit<ProjectRow, 'id' | 'user_id' | 'created_at'>>;
      };
      project_submissions: {
        Row: ProjectSubmissionRow;
        Insert: Partial<ProjectSubmissionRow> & {
          project_id: string;
          user_id: string;
          github_url: string;
        };
        Update: Partial<Omit<ProjectSubmissionRow, 'id' | 'user_id' | 'created_at'>>;
      };
      verified_skills: {
        Row: VerifiedSkillRow;
        Insert: Partial<VerifiedSkillRow> & { user_id: string; skill_name: string };
        Update: Partial<Omit<VerifiedSkillRow, 'id' | 'user_id' | 'created_at'>>;
      };
      mock_interviews: {
        Row: MockInterviewRow;
        Insert: Partial<MockInterviewRow> & {
          user_id: string;
          interview_type: MockInterviewRow['interview_type'];
        };
        Update: Partial<Omit<MockInterviewRow, 'id' | 'user_id' | 'created_at'>>;
      };
      interview_questions: {
        Row: InterviewQuestionRow;
        Insert: Partial<InterviewQuestionRow> & {
          interview_id: string;
          user_id: string;
          question_order: number;
          question_text: string;
        };
        Update: Partial<Omit<InterviewQuestionRow, 'id' | 'user_id' | 'created_at'>>;
      };
      interview_answers: {
        Row: InterviewAnswerRow;
        Insert: Partial<InterviewAnswerRow> & {
          question_id: string;
          interview_id: string;
          user_id: string;
          answer_text: string;
        };
        Update: Partial<Omit<InterviewAnswerRow, 'id' | 'user_id' | 'created_at'>>;
      };
      career_progress: {
        Row: CareerProgressRow;
        Insert: Partial<CareerProgressRow> & { user_id: string };
        Update: Partial<Omit<CareerProgressRow, 'id' | 'user_id' | 'created_at'>>;
      };
    };
  };
}
