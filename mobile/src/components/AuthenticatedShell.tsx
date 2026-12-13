import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { COLORS } from '../theme/colors';
import type {
  AssessmentAttemptItem,
  CareerProgressData,
  CertificateData,
  JobRecommendationItem,
  LearningRoadmapData,
  MockInterviewItem,
  ProfileData,
  ProjectItem,
  ProjectSubmissionItem,
  ResumeData,
  ResumeSuggestionItem,
  ResumeVersionItem,
  RoadmapTaskItem,
  RoadmapWeekData,
  SkillGapItem,
  SkillItem,
  TabKey,
  WeeklyAssessmentItem,
} from '../types/mobile';
import {
  CareerTabIcon,
  HomeTabIcon,
  ProfileTabIcon,
  ResumeTabIcon,
  RoadmapTabIcon,
} from './TabIcons';
import { HomeScreen } from '../screens/HomeScreen';
import { ResumeScannerScreen } from '../screens/ResumeScannerScreen';
import { RoadmapScreen } from '../screens/RoadmapScreen';
import { CareerScreen } from '../screens/CareerScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

interface AuthenticatedShellProps {
  session: Session;
  onSignOut: () => Promise<void>;
}

export function AuthenticatedShell({
  session,
  onSignOut,
}: AuthenticatedShellProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [progress, setProgress] = useState<CareerProgressData | null>(null);
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [resumeVersions, setResumeVersions] = useState<ResumeVersionItem[]>([]);
  const [resumeSuggestions, setResumeSuggestions] = useState<
    ResumeSuggestionItem[]
  >([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [skillGap, setSkillGap] = useState<SkillGapItem | null>(null);
  const [roadmap, setRoadmap] = useState<LearningRoadmapData | null>(null);
  const [roadmapWeeks, setRoadmapWeeks] = useState<RoadmapWeekData[]>([]);
  const [roadmapTasks, setRoadmapTasks] = useState<RoadmapTaskItem[]>([]);
  const [assessments, setAssessments] = useState<WeeklyAssessmentItem[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttemptItem[]>([]);
  const [jobs, setJobs] = useState<JobRecommendationItem[]>([]);
  const [interviews, setInterviews] = useState<MockInterviewItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmissionItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateData[]>([]);

  const user = session.user;
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const avatarUrl =
    (typeof metadata.avatar_url === 'string' && metadata.avatar_url) ||
    (typeof metadata.picture === 'string' && metadata.picture) ||
    null;

  const fallbackName =
    (typeof metadata.full_name === 'string' && metadata.full_name) ||
    (typeof metadata.name === 'string' && metadata.name) ||
    user.email?.split('@')[0] ||
    'Student';

  const displayName = profile?.full_name?.trim() || fallbackName;
  const email = profile?.email || user.email || '';

  const rawProvider = user.app_metadata?.provider;
  const authProvider =
    typeof rawProvider === 'string' && rawProvider.length > 0
      ? rawProvider.charAt(0).toUpperCase() + rawProvider.slice(1)
      : 'Email';

  const loadDashboardData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [
          profileRes,
          progressRes,
          resumesRes,
          versionsRes,
          suggestionsRes,
          skillsRes,
          gapRes,
          roadmapRes,
          assessmentsRes,
          attemptsRes,
          jobsRes,
          interviewsRes,
          projectsRes,
          submissionsRes,
          certsRes,
        ] = await Promise.all([
          supabase
            .from('profiles')
            .select(
              'id, full_name, email, role, branch, semester, target_company, target_role, recruiter_visible',
            )
            .eq('id', user.id)
            .maybeSingle(),
          supabase
            .from('career_progress')
            .select(
              'career_readiness_score, previous_readiness_score, readiness_history, resume_score, total_skills, verified_skills_count, completed_projects_count, interview_avg_score',
            )
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('resumes')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('resume_versions')
            .select('id, version_number, change_summary, content, created_at')
            .eq('user_id', user.id)
            .order('version_number', { ascending: false })
            .limit(10),
          supabase
            .from('resume_suggestions')
            .select('id, section, original_text, suggested_text, reason, status')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('skills')
            .select('id, name, proficiency, category, source')
            .eq('user_id', user.id)
            .order('proficiency', { ascending: false }),
          supabase
            .from('skill_gap_analysis')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('learning_roadmaps')
            .select(
              'id, title, total_weeks, status, unlocked_week, completed_weeks, is_completed, completed_at',
            )
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('weekly_assessments')
            .select('id, roadmap_id, week_number, title, questions')
            .eq('user_id', user.id)
            .order('week_number', { ascending: true }),
          supabase
            .from('assessment_attempts')
            .select('id, assessment_id, score, weak_areas, suggestions, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(10),
          supabase
            .from('job_recommendations')
            .select(
              'id, job_role, match_percentage, available_skills, missing_skills, reasoning, next_steps',
            )
            .eq('user_id', user.id)
            .order('match_percentage', { ascending: false })
            .limit(10),
          supabase
            .from('mock_interviews')
            .select(
              'id, interview_type, target_company, target_role, overall_score, status, created_at',
            )
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(15),
          supabase
            .from('projects')
            .select('id, week_number, title, description, requirements, target_skills')
            .eq('user_id', user.id)
            .order('week_number', { ascending: true }),
          supabase
            .from('project_submissions')
            .select('id, project_id, github_url, status, ai_feedback, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('certificates')
            .select(
              'id, certificate_code, student_name, course_title, readiness_score, issued_at',
            )
            .eq('user_id', user.id)
            .order('issued_at', { ascending: false }),
        ]);

        let loadedProfile = (profileRes.data as ProfileData | null) ?? null;

        if (!loadedProfile && !profileRes.error && user.email) {
          const { data: createdProfile } = await supabase
            .from('profiles')
            .upsert(
              {
                id: user.id,
                full_name: fallbackName,
                email: user.email,
                role: 'student',
              },
              { onConflict: 'id' },
            )
            .select(
              'id, full_name, email, role, branch, semester, target_company, target_role, recruiter_visible',
            )
            .maybeSingle();
          loadedProfile = (createdProfile as ProfileData | null) ?? null;
        }

        setProfile(loadedProfile);
        setProgress((progressRes.data as CareerProgressData | null) ?? null);
        setResumes((resumesRes.data as ResumeData[] | null) ?? []);
        setResumeVersions(
          (versionsRes.data as ResumeVersionItem[] | null) ?? [],
        );
        setResumeSuggestions(
          (suggestionsRes.data as ResumeSuggestionItem[] | null) ?? [],
        );
        setSkills((skillsRes.data as SkillItem[] | null) ?? []);
        setSkillGap((gapRes.data as SkillGapItem | null) ?? null);
        setAssessments(
          (assessmentsRes.data as WeeklyAssessmentItem[] | null) ?? [],
        );
        setAttempts((attemptsRes.data as AssessmentAttemptItem[] | null) ?? []);
        setJobs((jobsRes.data as JobRecommendationItem[] | null) ?? []);
        setInterviews(
          (interviewsRes.data as MockInterviewItem[] | null) ?? [],
        );
        setProjects((projectsRes.data as ProjectItem[] | null) ?? []);
        setSubmissions(
          (submissionsRes.data as ProjectSubmissionItem[] | null) ?? [],
        );
        setCertificates((certsRes.data as CertificateData[] | null) ?? []);

        const activeRoadmap =
          (roadmapRes.data as LearningRoadmapData | null) ?? null;
        setRoadmap(activeRoadmap);

        if (activeRoadmap) {
          const [{ data: tasksData }, { data: weeksData }] = await Promise.all([
            supabase
              .from('roadmap_tasks')
              .select(
                'id, roadmap_id, week_number, day_label, title, topic, practical_exercise, is_completed',
              )
              .eq('roadmap_id', activeRoadmap.id)
              .eq('user_id', user.id)
              .order('week_number', { ascending: true }),
            supabase
              .from('roadmap_weeks')
              .select('*')
              .eq('roadmap_id', activeRoadmap.id)
              .eq('user_id', user.id)
              .order('week_number', { ascending: true }),
          ]);
          setRoadmapTasks((tasksData as RoadmapTaskItem[] | null) ?? []);
          setRoadmapWeeks((weeksData as RoadmapWeekData[] | null) ?? []);
        } else {
          setRoadmapTasks([]);
          setRoadmapWeeks([]);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to load dashboard data.';
        Alert.alert('Sync issue', message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user.id, user.email, fallbackName],
  );

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

  const handleToggleTask = async (task: RoadmapTaskItem) => {
    setTogglingTaskId(task.id);
    const nextCompleted = !task.is_completed;
    setRoadmapTasks((prev) =>
      prev.map((item) =>
        item.id === task.id ? { ...item, is_completed: nextCompleted } : item,
      ),
    );

    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'toggle_roadmap_task',
          taskId: task.id,
          isCompleted: nextCompleted,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      if (data?.progress) {
        setProgress(data.progress as CareerProgressData);
      }
    } catch (err) {
      setRoadmapTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? { ...item, is_completed: task.is_completed }
            : item,
        ),
      );
      Alert.alert(
        'Update blocked',
        err instanceof Error ? err.message : 'Unable to update task.',
      );
    } finally {
      setTogglingTaskId(null);
    }
  };

  const handleSaveProfile = async (updates: {
    full_name: string;
    branch: string;
    semester: string;
    target_role: string;
    target_company: string;
    recruiter_visible: boolean;
  }) => {
    setSavingProfile(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email,
            role: profile?.role || 'student',
            full_name: updates.full_name,
            branch: updates.branch || null,
            semester: updates.semester || null,
            target_role: updates.target_role || null,
            target_company: updates.target_company || null,
            recruiter_visible: updates.recruiter_visible,
          },
          { onConflict: 'id' },
        )
        .select(
          'id, full_name, email, role, branch, semester, target_company, target_role, recruiter_visible',
        )
        .maybeSingle();

      if (error) throw error;
      if (data) setProfile(data as ProfileData);
      Alert.alert('Profile updated', 'Your career profile has been saved.');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not update profile.';
      Alert.alert('Save failed', message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOutPress = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'U';

  const latestMissingSkills = resumes[0]?.missing_skills ?? [];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" hidden={false} />

      {/* Top Brand Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.brandWrap}
          onPress={() => setActiveTab('home')}
          activeOpacity={0.8}
        >
          <Image
            source={
              activeTab === 'home'
                ? require('../../assets/careerly-home-logo.png')
                : require('../../assets/careerly-logo.png')
            }
            style={activeTab === 'home' ? styles.homeBrandLogo : styles.brandLogo}
            resizeMode="contain"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerAvatarBtn}
          onPress={() => setActiveTab('profile')}
          activeOpacity={0.8}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.headerAvatar} />
          ) : (
            <View style={styles.headerAvatarFallback}>
              <Text style={styles.headerAvatarText}>{initials}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.textPrimary} />
            <Text style={styles.loadingText}>
              Loading your CAREERLY-AI dashboard...
            </Text>
          </View>
        ) : activeTab === 'home' ? (
          <HomeScreen
            displayName={displayName}
            email={email}
            avatarUrl={avatarUrl}
            profile={profile}
            progress={progress}
            roadmap={roadmap}
            roadmapTasks={roadmapTasks}
            assessmentsCompleted={(roadmap?.completed_weeks ?? []).length}
            topJob={jobs[0] ?? null}
            skillsCount={skills.length}
            refreshing={refreshing}
            onRefresh={() => loadDashboardData(true)}
            onNavigate={setActiveTab}
          />
        ) : activeTab === 'resume' ? (
          <ResumeScannerScreen
            userId={user.id}
            userEmail={email}
            userName={displayName}
            targetRole={profile?.target_role || 'Software Engineer'}
            resumes={resumes}
            resumeVersions={resumeVersions}
            resumeSuggestions={resumeSuggestions}
            refreshing={refreshing}
            onRefresh={() => loadDashboardData(true)}
            onResumeAnalyzed={() => loadDashboardData(true)}
          />
        ) : activeTab === 'roadmap' ? (
          <RoadmapScreen
            hasSkillGap={Boolean(skillGap)}
            companyName={profile?.target_company || 'Google'}
            roleTitle={profile?.target_role || 'Software Engineer'}
            missingSkills={latestMissingSkills}
            roadmap={roadmap}
            roadmapWeeks={roadmapWeeks}
            tasks={roadmapTasks}
            assessments={assessments}
            attempts={attempts}
            togglingTaskId={togglingTaskId}
            refreshing={refreshing}
            onRefresh={() => loadDashboardData(true)}
            onToggleTask={handleToggleTask}
            onDataChanged={() => loadDashboardData(true)}
            onNavigate={setActiveTab}
          />
        ) : activeTab === 'career' ? (
          <CareerScreen
            userId={user.id}
            roadmapCompleted={Boolean(roadmap?.is_completed)}
            defaultCompany={profile?.target_company || 'Google'}
            defaultRole={profile?.target_role || 'Software Engineer'}
            skills={skills}
            jobs={jobs}
            skillGap={skillGap}
            interviews={interviews}
            projects={projects}
            submissions={submissions}
            refreshing={refreshing}
            onRefresh={() => loadDashboardData(true)}
            onDataChanged={() => loadDashboardData(true)}
          />
        ) : (
          <ProfileScreen
            displayName={displayName}
            email={email}
            avatarUrl={avatarUrl}
            authProvider={authProvider}
            profile={profile}
            certificates={certificates}
            certMilestones={{
              fiveWeeks: Boolean(roadmap?.is_completed),
              assessments: [1, 2, 3, 4, 5].every((w) =>
                (roadmap?.completed_weeks ?? []).includes(w),
              ),
              dailyClasses:
                roadmapTasks.length > 0 &&
                roadmapTasks.every((t) => t.is_completed),
              resumeSaved: resumeVersions.length > 0,
            }}
            onCertificateIssued={() => loadDashboardData(true)}
            saving={savingProfile}
            signingOut={signingOut}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOutPress}
          />
        )}
      </View>

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomBar}>
        {(
          [
            { key: 'home', label: 'Home', Icon: HomeTabIcon },
            { key: 'resume', label: 'Scanner', Icon: ResumeTabIcon },
            { key: 'roadmap', label: 'Roadmap', Icon: RoadmapTabIcon },
            { key: 'career', label: 'Career', Icon: CareerTabIcon },
            { key: 'profile', label: 'Profile', Icon: ProfileTabIcon },
          ] as const
        ).map(({ key, label, Icon }) => {
          const active = activeTab === key;
          const color = active ? COLORS.textPrimary : COLORS.textMuted;
          return (
            <TouchableOpacity
              key={key}
              style={styles.tabItem}
              onPress={() => setActiveTab(key)}
              activeOpacity={0.8}
            >
              <View style={[styles.tabPill, active && styles.tabPillActive]}>
                <Icon color={color} active={active} />
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
  },
  topBar: {
    height: 60,
    paddingHorizontal: 16,
    backgroundColor: COLORS.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandWrap: {
    justifyContent: 'center',
  },
  brandLogo: {
    width: 152,
    height: 44,
  },
  homeBrandLogo: {
    width: 44,
    height: 44,
  },
  headerAvatarBtn: {
    padding: 2,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.accentOlive,
  },
  headerAvatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.textPrimary,
    borderWidth: 1.5,
    borderColor: COLORS.accentOlive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: {
    color: COLORS.accentOlive,
    fontSize: 12,
    fontWeight: '800',
  },
  body: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    fontWeight: '600',
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgSurface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tabPillActive: {
    backgroundColor: COLORS.bgElevated,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
});
