// Phase 1 UI Preview Data — Clearly labelled sample data for demonstration until Supabase & Gemini phases are connected.

export const SAMPLE_STUDENT = {
  name: 'Aarav Sharma',
  email: 'aarav.sharma@college.edu',
  branch: 'B.Tech Computer Science & Engineering',
  semester: 'Semester 6',
  targetCompany: 'Amazon',
  targetRole: 'Full Stack Developer',
  careerReadinessScore: 74,
  resumeAnalysisScore: 81,
  totalSkills: 14,
  verifiedSkills: 6,
  completedProjects: 3,
  totalProjects: 5,
  interviewPerformance: 78,
};

export const LEARNING_PROGRESS_SERIES = [
  { week: 'Wk 1', readiness: 42, tasksCompleted: 8, target: 10 },
  { week: 'Wk 2', readiness: 55, tasksCompleted: 14, target: 16 },
  { week: 'Wk 3', readiness: 64, tasksCompleted: 21, target: 24 },
  { week: 'Wk 4', readiness: 70, tasksCompleted: 27, target: 30 },
  { week: 'Wk 5', readiness: 74, tasksCompleted: 31, target: 35 },
];

export const WEEKLY_ROADMAP_PREVIEW = [
  {
    week: 1,
    title: 'Core CS & Programming Fundamentals',
    progress: 100,
    status: 'completed' as const,
    tasksDone: 7,
    totalTasks: 7,
  },
  {
    week: 2,
    title: 'Modern Frontend & TypeScript Architecture',
    progress: 100,
    status: 'completed' as const,
    tasksDone: 7,
    totalTasks: 7,
  },
  {
    week: 3,
    title: 'Backend APIs, Auth & Security',
    progress: 71,
    status: 'in_progress' as const,
    tasksDone: 5,
    totalTasks: 7,
  },
  {
    week: 4,
    title: 'Database Design, Indexing & Integration',
    progress: 28,
    status: 'in_progress' as const,
    tasksDone: 2,
    totalTasks: 7,
  },
  {
    week: 5,
    title: 'Capstone Deployment & Mock Interviews',
    progress: 0,
    status: 'upcoming' as const,
    tasksDone: 0,
    totalTasks: 7,
  },
];

export const UPCOMING_TASKS = [
  {
    id: 't1',
    title: 'Implement JWT Refresh & Role-Based Middleware',
    module: 'Week 3 · Backend Development',
    due: 'Today',
    priority: 'High' as const,
  },
  {
    id: 't2',
    title: 'Submit RESTful Task API GitHub Repo for AI Review',
    module: 'Project Verification',
    due: 'Tomorrow',
    priority: 'High' as const,
  },
  {
    id: 't3',
    title: 'Complete Amazon Full-Stack Technical Mock Interview',
    module: 'AI Mock Interview',
    due: 'In 2 days',
    priority: 'Medium' as const,
  },
  {
    id: 't4',
    title: 'Optimize PostgreSQL Composite Indexes Exercise',
    module: 'Week 4 · Database & Integration',
    due: 'In 3 days',
    priority: 'Low' as const,
  },
];

export const SKILL_GAP_PREVIEW = [
  { skill: 'React & TypeScript', current: 85, required: 85, status: 'Strong' as const },
  { skill: 'HTML5 / Tailwind CSS', current: 90, required: 80, status: 'Strong' as const },
  { skill: 'Node.js & REST APIs', current: 65, required: 85, status: 'Basic' as const },
  { skill: 'PostgreSQL & RLS', current: 45, required: 80, status: 'Basic' as const },
  { skill: 'System Design & Caching', current: 20, required: 75, status: 'Missing' as const },
  { skill: 'Docker & CI/CD', current: 15, required: 70, status: 'Missing' as const },
];

export const SAMPLE_TESTIMONIALS = [
  {
    name: 'Priya Nair (Sample Student)',
    role: 'Final Year CSE · Placed as Software Engineer',
    quote:
      'Careerly AI pinpointed my exact PostgreSQL and system design gaps in minutes. Following the 5-week roadmap and verifying my projects gave me real confidence in technical rounds.',
    score: 'Readiness: 48% → 89%',
  },
  {
    name: 'Rohan Kulkarni (Sample Student)',
    role: 'IT Undergraduate · Frontend Developer Track',
    quote:
      'The AI mock interview asked follow-up questions tailored to my resume and gave me concrete, actionable feedback on how to structure my answers.',
    score: 'Interview Score: 61 → 86/100',
  },
  {
    name: 'Ananya Verma (Sample Student)',
    role: 'Pre-Final Year · Data Analyst Track',
    quote:
      'Having verified skills automatically reflected in my updated PDF resume made campus placement preparation organized and measurable.',
    score: 'Verified Skills: 9/10',
  },
];
