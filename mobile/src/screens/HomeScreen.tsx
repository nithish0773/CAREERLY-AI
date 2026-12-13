import React from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../theme/colors';
import type {
  CareerProgressData,
  JobRecommendationItem,
  LearningRoadmapData,
  ProfileData,
  RoadmapTaskItem,
  TabKey,
} from '../types/mobile';

interface HomeScreenProps {
  displayName: string;
  email: string;
  avatarUrl: string | null;
  profile: ProfileData | null;
  progress: CareerProgressData | null;
  roadmap: LearningRoadmapData | null;
  roadmapTasks: RoadmapTaskItem[];
  assessmentsCompleted: number;
  topJob: JobRecommendationItem | null;
  skillsCount: number;
  refreshing: boolean;
  onRefresh: () => void;
  onNavigate: (tab: TabKey) => void;
}

export function HomeScreen({
  displayName,
  email,
  avatarUrl,
  profile,
  progress,
  roadmap,
  roadmapTasks,
  assessmentsCompleted,
  topJob,
  skillsCount,
  refreshing,
  onRefresh,
  onNavigate,
}: HomeScreenProps) {
  const readinessScore = Math.min(
    100,
    Math.max(0, Math.round(progress?.career_readiness_score ?? 0)),
  );
  const previousScore = Math.min(
    100,
    Math.max(0, Math.round(progress?.previous_readiness_score ?? 0)),
  );
  const scoreDelta = readinessScore - previousScore;
  const history = progress?.readiness_history ?? [];
  const completedTasks = roadmapTasks.filter((t) => t.is_completed).length;
  const totalTasks = roadmapTasks.length;
  const pendingTasks = Math.max(0, totalTasks - completedTasks);
  const roadmapPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.textPrimary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Welcome / User Identity Card */}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeRow}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
          <View style={styles.welcomeTextWrap}>
            <View style={styles.badgeRow}>
              <Text style={styles.welcomeKicker}>STUDENT DASHBOARD</Text>
              <View style={styles.livePill}>
                <Text style={styles.livePillText}>LIVE</Text>
              </View>
            </View>
            <Text style={styles.welcomeTitle} numberOfLines={1}>
              Welcome, {displayName}
            </Text>
            <Text style={styles.welcomeEmail} numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>

        <View style={styles.targetStrip}>
          <Text style={styles.targetText} numberOfLines={2}>
            {profile?.branch || 'Set branch in Profile'}
            {'  •  '}
            <Text style={styles.targetHighlight}>
              {profile?.target_role || 'Target Role'}
            </Text>
            {profile?.target_company ? ` at ${profile.target_company}` : ''}
          </Text>
        </View>
      </View>

      {/* Career Readiness Hero Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View>
            <Text style={styles.heroEyebrow}>CAREER READINESS SCORE</Text>
            <Text style={styles.heroScore}>{readinessScore}%</Text>
          </View>
          <TouchableOpacity
            style={styles.heroButton}
            onPress={() => onNavigate('resume')}
            activeOpacity={0.85}
          >
            <Text style={styles.heroButtonText}>Scan Resume</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${readinessScore}%` }]}
          />
        </View>
        <Text style={styles.heroCaption}>
          Previous: {previousScore}% • Change:{' '}
          {scoreDelta >= 0 ? `+${scoreDelta}%` : `${scoreDelta}%`} • Assessments:{' '}
          {assessmentsCompleted}/5
        </Text>

        {history.length > 0 && (
          <View style={styles.trendRow}>
            {history.slice(-6).map((pt, idx) => (
              <View key={idx} style={styles.trendCol}>
                <View style={styles.trendBarTrack}>
                  <View
                    style={[
                      styles.trendBarFill,
                      { height: `${Math.max(8, pt.score)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.trendLabel}>{pt.score}%</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* 2x2 KPI Grid */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Resume ATS</Text>
          <Text style={styles.kpiValue}>
            {progress?.resume_score ?? 0}
            <Text style={styles.kpiUnit}>/100</Text>
          </Text>
          <Text style={styles.kpiMeta}>ATS-evaluated</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Verified Skills</Text>
          <Text style={styles.kpiValue}>
            {progress?.verified_skills_count ?? 0}
            <Text style={styles.kpiUnit}>
              /{progress?.total_skills ?? skillsCount}
            </Text>
          </Text>
          <Text style={styles.kpiMeta}>Tracked & verified</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Projects</Text>
          <Text style={styles.kpiValue}>
            {progress?.completed_projects_count ?? 0}
            <Text style={styles.kpiUnit}>/5</Text>
          </Text>
          <Text style={styles.kpiMeta}>Verified builds</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Interview Avg</Text>
          <Text style={styles.kpiValue}>
            {progress?.interview_avg_score ?? 0}
            <Text style={styles.kpiUnit}>%</Text>
          </Text>
          <Text style={styles.kpiMeta}>Mock sessions</Text>
        </View>
      </View>

      {/* Resume Scanner Quick Card */}
      <TouchableOpacity
        style={styles.sectionCard}
        onPress={() => onNavigate('resume')}
        activeOpacity={0.85}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>AI Resume Scanner & Builder</Text>
          <Text style={styles.sectionLink}>Scan →</Text>
        </View>
        <Text style={styles.sectionMeta}>
          Upload PDF/DOCX resumes for Gemini AI ATS scoring, keyword matching,
          scan history, and resume builder.
        </Text>
      </TouchableOpacity>

      {/* Active Roadmap Preview */}
      <TouchableOpacity
        style={styles.sectionCard}
        onPress={() => onNavigate('roadmap')}
        activeOpacity={0.85}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Learning Roadmap</Text>
          <Text style={styles.sectionLink}>Open →</Text>
        </View>
        {roadmap ? (
          <>
            <Text style={styles.sectionSubtitle}>{roadmap.title}</Text>
            <View style={styles.lightProgressTrack}>
              <View
                style={[
                  styles.lightProgressFill,
                  { width: `${roadmapPct}%` },
                ]}
              />
            </View>
            <Text style={styles.sectionMeta}>
              Completed: {completedTasks} • Pending: {pendingTasks} • Total:{' '}
              {totalTasks} ({roadmapPct}%)
            </Text>
          </>
        ) : (
          <Text style={styles.sectionMeta}>
            Tap to view your 5-week roadmap & track daily study tasks.
          </Text>
        )}
      </TouchableOpacity>

      {/* Top Job Recommendation Preview */}
      <TouchableOpacity
        style={styles.sectionCard}
        onPress={() => onNavigate('career')}
        activeOpacity={0.85}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Job Match</Text>
          <Text style={styles.sectionLink}>Explore →</Text>
        </View>
        {topJob ? (
          <>
            <View style={styles.jobRow}>
              <Text style={styles.sectionSubtitle}>{topJob.job_role}</Text>
              <View style={styles.matchBadge}>
                <Text style={styles.matchBadgeText}>
                  {topJob.match_percentage}% Match
                </Text>
              </View>
            </View>
            <Text style={styles.sectionMeta} numberOfLines={2}>
              {topJob.reasoning}
            </Text>
          </>
        ) : (
          <Text style={styles.sectionMeta}>
            View your tracked skills, job matches, and mock interview history.
          </Text>
        )}
      </TouchableOpacity>

      {/* Profile Action Card */}
      <TouchableOpacity
        style={styles.sectionCard}
        onPress={() => onNavigate('profile')}
        activeOpacity={0.85}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile & Target Goal</Text>
          <Text style={styles.sectionLink}>Edit →</Text>
        </View>
        <Text style={styles.sectionMeta}>
          Update your branch, semester, target company, or sign out securely.
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  welcomeCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: COLORS.accentOlive,
  },
  avatarFallback: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.textPrimary,
    borderWidth: 2,
    borderColor: COLORS.accentOlive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: COLORS.accentOlive,
    fontSize: 18,
    fontWeight: '800',
  },
  welcomeTextWrap: { flex: 1 },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  welcomeKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: COLORS.accentOliveDark,
  },
  livePill: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  livePillText: {
    color: COLORS.successText,
    fontSize: 9,
    fontWeight: '800',
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  welcomeEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  targetStrip: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.bgElevated,
  },
  targetText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  targetHighlight: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: COLORS.textPrimary,
    borderRadius: 18,
    padding: 18,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroEyebrow: {
    color: COLORS.accentOlive,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroScore: {
    color: COLORS.white,
    fontSize: 34,
    fontWeight: '900',
    marginTop: 4,
  },
  heroButton: {
    backgroundColor: COLORS.accentOlive,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  heroButtonText: {
    color: COLORS.darkSurface,
    fontSize: 12.5,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accentOlive,
    borderRadius: 999,
  },
  heroCaption: {
    color: '#D3C8B8',
    fontSize: 11.5,
    marginTop: 10,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  trendCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  trendBarTrack: {
    width: '100%',
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  trendBarFill: {
    width: '100%',
    backgroundColor: COLORS.accentOlive,
    borderRadius: 6,
  },
  trendLabel: {
    fontSize: 10,
    color: '#D3C8B8',
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.4%',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  kpiUnit: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  kpiMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  sectionCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sectionLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.accentOliveDark,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    flex: 1,
  },
  sectionMeta: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  lightProgressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.bgElevated,
    overflow: 'hidden',
    marginBottom: 8,
  },
  lightProgressFill: {
    height: '100%',
    backgroundColor: COLORS.textPrimary,
    borderRadius: 999,
  },
  jobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  matchBadge: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  matchBadgeText: {
    color: COLORS.successText,
    fontSize: 11,
    fontWeight: '800',
  },
});
