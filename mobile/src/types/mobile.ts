export type TabKey = 'home' | 'resume' | 'roadmap' | 'career' | 'profile';

export interface ProfileData {
  id: string;
  full_name: string;
  email: string;
  role: 'student' | 'recruiter' | 'admin';
  branch: string | null;
  semester: string | null;
  target_company: string | null;
  target_role: string | null;
  recruiter_visible: boolean;
}

export interface CareerProgressData {
  career_readiness_score: number;
  previous_readiness_score?: number;
  readiness_history?: Array<{ date: string; score: number; label: string }>;
  resume_score: number;
  total_skills: number;
  verified_skills_count: number;
  completed_projects_count: number;
  interview_avg_score: number;
}

export interface ResumeData {
  id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  extracted_name: string | null;
  education: string | null;
  experience: string | null;
  certifications: string[];
  projects_summary: string[];
  skills: string[];
  soft_skills: string[];
  ats_score: number | null;
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  suggestions: string[];
  created_at: string;
  updated_at: string;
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

export interface ResumeVersionItem {
  id: string;
  version_number: number;
  change_summary: string;
  content: ResumeBuilderContent;
  created_at: string;
}

export interface ResumeSuggestionItem {
  id: string;
  section: string;
  original_text: string | null;
  suggested_text: string;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface SkillItem {
  id: string;
  name: string;
  proficiency: number;
  category: 'strong' | 'basic' | 'missing' | 'recommended';
  source: 'resume' | 'manual' | 'verified';
}

export interface SkillGapItem {
  id: string;
  company_name?: string;
  role_title?: string;
  readiness_match_pct: number;
  strong_skills: Array<{ skill: string; proficiency: number; required: number } | string>;
  partial_skills?: Array<{ skill: string; proficiency: number; required: number } | string>;
  missing_skills: Array<{ skill: string; proficiency: number; required: number } | string>;
  recommended_skills: string[];
  created_at: string;
}

export interface LearningRoadmapData {
  id: string;
  title: string;
  total_weeks: number;
  status: 'active' | 'completed' | 'archived';
  unlocked_week?: number;
  completed_weeks?: number[];
  is_completed?: boolean;
  completed_at?: string | null;
}

export interface DailyClassItem {
  day: string;
  title: string;
  summary: string;
  explanation?: string;
  materials?: string[];
  examples?: string[];
  exercise?: string;
  resources?: Array<{ label: string; url: string }>;
}

export interface RoadmapWeekData {
  id: string;
  roadmap_id: string;
  week_number: number;
  title: string;
  objectives: string[];
  daily_classes: DailyClassItem[];
  ai_lesson: string;
  topics: string[];
  coding_assignments: string[];
  resources: Array<{ label: string; url: string }>;
  mini_project: string;
}

export interface CertificateData {
  id: string;
  certificate_code: string;
  student_name: string;
  course_title: string;
  readiness_score: number;
  issued_at: string;
}

export interface RoadmapTaskItem {
  id: string;
  roadmap_id: string;
  week_number: number;
  day_label: string;
  title: string;
  topic: string | null;
  practical_exercise: string | null;
  is_completed: boolean;
}

export interface WeeklyAssessmentItem {
  id: string;
  roadmap_id: string;
  week_number: number;
  title: string;
  questions: Array<{
    id: string;
    type: string;
    question: string;
    options?: string[];
  }>;
}

export interface AssessmentAttemptItem {
  id: string;
  assessment_id: string;
  score: number;
  weak_areas: string[];
  suggestions: string[];
  created_at: string;
}

export interface JobRecommendationItem {
  id: string;
  job_role: string;
  match_percentage: number;
  available_skills: string[];
  missing_skills: string[];
  reasoning: string;
  next_steps?: string[];
}

export interface MockInterviewItem {
  id: string;
  interview_type: 'technical' | 'hr' | 'company_specific' | 'role_specific';
  target_company: string | null;
  target_role: string | null;
  overall_score: number | null;
  status: 'in_progress' | 'completed';
  created_at: string;
}

export interface InterviewQuestionItem {
  id: string;
  interview_id: string;
  question_order: number;
  question_text: string;
}

export interface ProjectItem {
  id: string;
  week_number: number;
  title: string;
  description: string;
  requirements: string[];
  target_skills: string[];
}

export interface ProjectSubmissionItem {
  id: string;
  project_id: string;
  github_url: string;
  status: 'pending' | 'verified' | 'needs_revision';
  ai_feedback: string | null;
  created_at: string;
}
