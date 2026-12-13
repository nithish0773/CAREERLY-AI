import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { COLORS } from '../theme/colors';
import type {
  InterviewQuestionItem,
  JobRecommendationItem,
  MockInterviewItem,
  ProjectItem,
  ProjectSubmissionItem,
  SkillGapItem,
  SkillItem,
} from '../types/mobile';

interface CareerScreenProps {
  userId: string;
  roadmapCompleted: boolean;
  defaultCompany: string;
  defaultRole: string;
  skills: SkillItem[];
  jobs: JobRecommendationItem[];
  skillGap: SkillGapItem | null;
  interviews: MockInterviewItem[];
  projects: ProjectItem[];
  submissions: ProjectSubmissionItem[];
  refreshing: boolean;
  onRefresh: () => void;
  onDataChanged: () => Promise<void>;
}

type SubTab = 'skills' | 'jobs' | 'gap' | 'interviews' | 'projects';

export function CareerScreen({
  userId,
  roadmapCompleted,
  defaultCompany,
  defaultRole,
  skills,
  jobs,
  skillGap,
  interviews,
  projects,
  submissions,
  refreshing,
  onRefresh,
  onDataChanged,
}: CareerScreenProps) {
  const [subTab, setSubTab] = useState<SubTab>('skills');

  // Skills management
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProf, setNewSkillProf] = useState('75');
  const [savingSkill, setSavingSkill] = useState(false);

  // Jobs
  const [generatingJobs, setGeneratingJobs] = useState(false);

  // Skill Gap
  const [gapCompany, setGapCompany] = useState(defaultCompany || 'Google');
  const [gapRole, setGapRole] = useState(defaultRole || 'Software Engineer');
  const [analyzingGap, setAnalyzingGap] = useState(false);

  // Mock Interview
  const [interviewType, setInterviewType] = useState<
    'technical' | 'hr' | 'company_specific' | 'role_specific'
  >('technical');
  const [startingInterview, setStartingInterview] = useState(false);
  const [activeInterview, setActiveInterview] =
    useState<MockInterviewItem | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestionItem[]>([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [lastEvalFeedback, setLastEvalFeedback] = useState<{
    score: number;
    feedback: string;
    suggested_answer: string;
  } | null>(null);

  // Projects
  const [repoUrls, setRepoUrls] = useState<Record<string, string>>({});
  const [submittingProjectId, setSubmittingProjectId] = useState<string | null>(
    null,
  );

  const handleAddSkill = async () => {
    const name = newSkillName.trim();
    if (!name) {
      Alert.alert('Missing skill', 'Enter a skill name.');
      return;
    }
    const prof = Math.max(0, Math.min(100, Number(newSkillProf) || 70));
    setSavingSkill(true);
    try {
      const { error } = await supabase.from('skills').upsert(
        {
          user_id: userId,
          name,
          proficiency: prof,
          category: prof >= 75 ? 'strong' : prof >= 45 ? 'basic' : 'missing',
          source: 'manual',
        },
        { onConflict: 'user_id,name' },
      );
      if (error) throw error;
      setNewSkillName('');
      await onDataChanged();
    } catch (err) {
      Alert.alert(
        'Failed',
        err instanceof Error ? err.message : 'Could not save skill.',
      );
    } finally {
      setSavingSkill(false);
    }
  };

  const handleDeleteSkill = async (skillId: string) => {
    const { error } = await supabase
      .from('skills')
      .delete()
      .eq('id', skillId)
      .eq('user_id', userId);
    if (!error) await onDataChanged();
  };

  const handleGenerateJobs = async () => {
    setGeneratingJobs(true);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: { action: 'recommend_roles' },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      await onDataChanged();
      Alert.alert('Recommendations updated', 'AI job matches are ready.');
    } catch (err) {
      Alert.alert(
        'Failed',
        err instanceof Error ? err.message : 'Could not generate job matches.',
      );
    } finally {
      setGeneratingJobs(false);
    }
  };

  const handleAnalyzeGap = async () => {
    if (!gapCompany.trim() || !gapRole.trim()) {
      Alert.alert('Missing fields', 'Enter both target company and role.');
      return;
    }
    setAnalyzingGap(true);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'analyze_skill_gap',
          companyName: gapCompany.trim(),
          roleTitle: gapRole.trim(),
          isCustom: true,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      await onDataChanged();
      Alert.alert('Skill Gap Complete', 'Readiness score and gaps updated.');
    } catch (err) {
      Alert.alert(
        'Analysis failed',
        err instanceof Error ? err.message : 'Could not analyze skill gap.',
      );
    } finally {
      setAnalyzingGap(false);
    }
  };

  const handleStartInterview = async () => {
    setStartingInterview(true);
    setLastEvalFeedback(null);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'start_interview',
          category: interviewType,
          company: defaultCompany || 'Google',
          role: defaultRole || 'Software Engineer',
          isLiveCamera: false,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      setActiveInterview(data.interview as MockInterviewItem);
      setQuestions((data.questions as InterviewQuestionItem[]) ?? []);
      setQuestionIdx(0);
      setAnswerText('');
    } catch (err) {
      Alert.alert(
        'Interview error',
        err instanceof Error ? err.message : 'Could not start interview.',
      );
    } finally {
      setStartingInterview(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!activeInterview || !questions[questionIdx]) return;
    if (!answerText.trim()) {
      Alert.alert('Empty answer', 'Please enter your response.');
      return;
    }
    setSubmittingAnswer(true);
    try {
      const q = questions[questionIdx];
      const isFinal = questionIdx === questions.length - 1;
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'evaluate_answer',
          interviewId: activeInterview.id,
          questionId: q.id,
          questionText: q.question_text,
          answerText: answerText.trim(),
          isFinalQuestion: isFinal,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));

      setLastEvalFeedback({
        score: data?.answer?.score ?? 0,
        feedback: data?.answer?.feedback ?? '',
        suggested_answer: data?.answer?.suggested_answer ?? '',
      });
      setAnswerText('');

      if (isFinal) {
        await onDataChanged();
        Alert.alert(
          'Interview completed',
          `Overall score: ${data?.overallScore ?? 0}%`,
        );
        setActiveInterview(null);
        setQuestions([]);
      } else {
        setQuestionIdx((idx) => idx + 1);
      }
    } catch (err) {
      Alert.alert(
        'Evaluation failed',
        err instanceof Error ? err.message : 'Could not evaluate answer.',
      );
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleSubmitProject = async (projectId: string) => {
    const url = (repoUrls[projectId] ?? '').trim();
    if (!url.startsWith('http')) {
      Alert.alert('Invalid URL', 'Enter a valid GitHub repository URL.');
      return;
    }
    setSubmittingProjectId(projectId);
    try {
      const { error } = await supabase.from('project_submissions').insert({
        project_id: projectId,
        user_id: userId,
        github_url: url,
        status: 'pending',
      });
      if (error) throw error;
      setRepoUrls((prev) => ({ ...prev, [projectId]: '' }));
      await onDataChanged();
      Alert.alert('Submitted', 'Project submitted for verification.');
    } catch (err) {
      Alert.alert(
        'Submit failed',
        err instanceof Error ? err.message : 'Could not submit project.',
      );
    } finally {
      setSubmittingProjectId(null);
    }
  };

  const formatSkillItem = (
    item: { skill: string; proficiency: number; required: number } | string,
  ) =>
    typeof item === 'string'
      ? item
      : `${item.skill} (${item.proficiency}% / ${item.required}%)`;

  const categoryStyle = (category: SkillItem['category']) => {
    switch (category) {
      case 'strong':
        return { bg: COLORS.successBg, text: COLORS.successText, label: 'Strong' };
      case 'basic':
        return { bg: COLORS.warningBg, text: COLORS.warningText, label: 'Basic' };
      case 'missing':
        return { bg: COLORS.dangerBg, text: COLORS.dangerText, label: 'Missing' };
      default:
        return { bg: COLORS.bgElevated, text: COLORS.textSecondary, label: 'Recommended' };
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.subTabsScroll}
        contentContainerStyle={styles.subTabsContent}
      >
        {(
          [
            { key: 'skills', label: `Skills (${skills.length})` },
            { key: 'jobs', label: `Jobs (${jobs.length})` },
            { key: 'gap', label: 'Skill Gap' },
            { key: 'interviews', label: `Interview (${interviews.length})` },
            { key: 'projects', label: `Projects (${projects.length})` },
          ] as const
        ).map((item) => {
          const active = subTab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.pillTab, active && styles.pillTabActive]}
              onPress={() => setSubTab(item.key)}
              activeOpacity={0.85}
            >
              <Text
                style={[styles.pillTabText, active && styles.pillTabTextActive]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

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
        {/* SKILLS TAB */}
        {subTab === 'skills' && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Add or Update Skill</Text>
              <View style={styles.rowInputs}>
                <TextInput
                  style={[styles.input, styles.flex2]}
                  placeholder="Skill (e.g. React)"
                  placeholderTextColor={COLORS.textMuted}
                  value={newSkillName}
                  onChangeText={setNewSkillName}
                />
                <TextInput
                  style={[styles.input, styles.flex1]}
                  placeholder="%"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                  value={newSkillProf}
                  onChangeText={setNewSkillProf}
                />
              </View>
              <TouchableOpacity
                style={[styles.primaryBtn, savingSkill && styles.disabled]}
                onPress={handleAddSkill}
                disabled={savingSkill}
              >
                <Text style={styles.primaryBtnText}>
                  {savingSkill ? 'Saving...' : 'SAVE SKILL'}
                </Text>
              </TouchableOpacity>
            </View>

            {skills.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No Tracked Skills Yet</Text>
                <Text style={styles.emptyBody}>
                  Scan your resume or add skills above to track proficiency.
                </Text>
              </View>
            ) : (
              skills.map((skill) => {
                const badge = categoryStyle(skill.category);
                const pct = Math.min(100, Math.max(0, skill.proficiency ?? 0));
                return (
                  <View key={skill.id} style={styles.card}>
                    <View style={styles.cardRow}>
                      <Text style={styles.cardTitle}>{skill.name}</Text>
                      <View
                        style={[styles.badge, { backgroundColor: badge.bg }]}
                      >
                        <Text style={[styles.badgeText, { color: badge.text }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[styles.progressFill, { width: `${pct}%` }]}
                      />
                    </View>
                    <View style={styles.cardFooter}>
                      <Text style={styles.meta}>
                        Proficiency: {pct}% • {skill.source}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleDeleteSkill(skill.id)}
                      >
                        <Text style={styles.deleteLink}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}

        {/* JOBS TAB */}
        {subTab === 'jobs' && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>AI Job Recommendations</Text>
              <Text style={styles.bodyText}>
                Match your scanned resume and skills against target career roles.
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, generatingJobs && styles.disabled]}
                onPress={handleGenerateJobs}
                disabled={generatingJobs}
              >
                {generatingJobs ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {jobs.length > 0
                      ? 'REFRESH AI JOB MATCHES'
                      : 'FIND MATCHING ROLES'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {jobs.map((job) => (
              <View key={job.id} style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardTitle}>{job.job_role}</Text>
                  <View
                    style={[styles.badge, { backgroundColor: COLORS.successBg }]}
                  >
                    <Text
                      style={[styles.badgeText, { color: COLORS.successText }]}
                    >
                      {job.match_percentage}% Match
                    </Text>
                  </View>
                </View>
                <Text style={styles.bodyText}>{job.reasoning}</Text>
                {job.available_skills.length > 0 && (
                  <Text style={styles.skillLine}>
                    <Text style={styles.skillLabel}>Matched: </Text>
                    {job.available_skills.slice(0, 6).join(', ')}
                  </Text>
                )}
                {job.missing_skills.length > 0 && (
                  <Text style={styles.skillLine}>
                    <Text style={styles.skillLabel}>To learn: </Text>
                    {job.missing_skills.slice(0, 6).join(', ')}
                  </Text>
                )}
              </View>
            ))}
          </>
        )}

        {/* SKILL GAP TAB */}
        {subTab === 'gap' && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Company & Skill Gap Analysis</Text>
              <TextInput
                style={styles.input}
                placeholder="Target Company (e.g. Google)"
                placeholderTextColor={COLORS.textMuted}
                value={gapCompany}
                onChangeText={setGapCompany}
              />
              <TextInput
                style={styles.input}
                placeholder="Target Role (e.g. Software Engineer)"
                placeholderTextColor={COLORS.textMuted}
                value={gapRole}
                onChangeText={setGapRole}
              />
              <TouchableOpacity
                style={[styles.primaryBtn, analyzingGap && styles.disabled]}
                onPress={handleAnalyzeGap}
                disabled={analyzingGap}
              >
                {analyzingGap ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    ANALYZE SKILL GAP WITH AI
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {skillGap && (
              <View style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardTitle}>
                    {skillGap.company_name || gapCompany} —{' '}
                    {skillGap.role_title || gapRole}
                  </Text>
                  <View
                    style={[styles.badge, { backgroundColor: COLORS.successBg }]}
                  >
                    <Text
                      style={[styles.badgeText, { color: COLORS.successText }]}
                    >
                      {skillGap.readiness_match_pct}% Ready
                    </Text>
                  </View>
                </View>

                {skillGap.strong_skills.length > 0 && (
                  <Text style={styles.skillLine}>
                    <Text style={styles.skillLabel}>Strong: </Text>
                    {skillGap.strong_skills.map(formatSkillItem).join(' • ')}
                  </Text>
                )}
                {skillGap.missing_skills.length > 0 && (
                  <Text style={styles.skillLine}>
                    <Text style={styles.skillLabel}>Missing: </Text>
                    {skillGap.missing_skills.map(formatSkillItem).join(' • ')}
                  </Text>
                )}
                {skillGap.recommended_skills.length > 0 && (
                  <Text style={styles.bodyText}>
                    {skillGap.recommended_skills.join('\n• ')}
                  </Text>
                )}
              </View>
            )}
          </>
        )}

        {/* INTERVIEWS TAB */}
        {subTab === 'interviews' && (
          <>
            {!roadmapCompleted ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  AI Mock Interview Locked
                </Text>
                <Text style={styles.emptyBody}>
                  Complete all 5 weeks and all 5 weekly assessments in your
                  Roadmap to unlock personalized AI Mock Interviews.
                </Text>
              </View>
            ) : !activeInterview ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>AI Mock Interview</Text>
                <Text style={styles.bodyText}>
                  Practice 5 tailored questions for {defaultRole || 'your role'}
                  {defaultCompany ? ` at ${defaultCompany}` : ''}.
                </Text>
                <View style={styles.typeRow}>
                  {(
                    [
                      { key: 'technical', label: 'Technical' },
                      { key: 'hr', label: 'HR' },
                      { key: 'company_specific', label: 'Company' },
                      { key: 'role_specific', label: 'Role' },
                    ] as const
                  ).map((t) => (
                    <TouchableOpacity
                      key={t.key}
                      style={[
                        styles.typePill,
                        interviewType === t.key && styles.typePillActive,
                      ]}
                      onPress={() => setInterviewType(t.key)}
                    >
                      <Text
                        style={[
                          styles.typePillText,
                          interviewType === t.key && styles.typePillTextActive,
                        ]}
                      >
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    startingInterview && styles.disabled,
                  ]}
                  onPress={handleStartInterview}
                  disabled={startingInterview}
                >
                  {startingInterview ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      START 5-QUESTION INTERVIEW
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.meta}>
                  Question {questionIdx + 1} of {questions.length}
                </Text>
                <Text style={styles.cardTitle}>
                  {questions[questionIdx]?.question_text}
                </Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  multiline
                  placeholder="Write your interview answer..."
                  placeholderTextColor={COLORS.textMuted}
                  value={answerText}
                  onChangeText={setAnswerText}
                />
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    submittingAnswer && styles.disabled,
                  ]}
                  onPress={handleSubmitAnswer}
                  disabled={submittingAnswer}
                >
                  {submittingAnswer ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      SUBMIT ANSWER FOR AI FEEDBACK
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {lastEvalFeedback && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  Previous Answer Score: {lastEvalFeedback.score}%
                </Text>
                <Text style={styles.bodyText}>{lastEvalFeedback.feedback}</Text>
                {lastEvalFeedback.suggested_answer ? (
                  <Text style={styles.skillLine}>
                    <Text style={styles.skillLabel}>Suggested: </Text>
                    {lastEvalFeedback.suggested_answer}
                  </Text>
                ) : null}
              </View>
            )}

            {interviews.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardTitle}>
                    {item.target_role || item.interview_type.replace('_', ' ')}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor:
                          item.status === 'completed'
                            ? COLORS.successBg
                            : COLORS.warningBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        {
                          color:
                            item.status === 'completed'
                              ? COLORS.successText
                              : COLORS.warningText,
                        },
                      ]}
                    >
                      {item.overall_score !== null
                        ? `${item.overall_score}%`
                        : 'In Progress'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.meta}>
                  {item.target_company || 'General Practice'} •{' '}
                  {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>
            ))}
          </>
        )}

        {/* PROJECTS TAB */}
        {subTab === 'projects' && (
          <>
            {projects.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No Projects Assigned Yet</Text>
                <Text style={styles.emptyBody}>
                  Generate a 5-week roadmap to unlock weekly verification
                  projects.
                </Text>
              </View>
            ) : (
              projects.map((proj) => {
                const sub = submissions.find((s) => s.project_id === proj.id);
                return (
                  <View key={proj.id} style={styles.card}>
                    <View style={styles.cardRow}>
                      <Text style={styles.cardTitle}>
                        Week {proj.week_number}: {proj.title}
                      </Text>
                      {sub && (
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor:
                                sub.status === 'verified'
                                  ? COLORS.successBg
                                  : COLORS.warningBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.badgeText,
                              {
                                color:
                                  sub.status === 'verified'
                                    ? COLORS.successText
                                    : COLORS.warningText,
                              },
                            ]}
                          >
                            {sub.status.toUpperCase()}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.bodyText}>{proj.description}</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="https://github.com/username/repo"
                      placeholderTextColor={COLORS.textMuted}
                      autoCapitalize="none"
                      value={repoUrls[proj.id] ?? sub?.github_url ?? ''}
                      onChangeText={(val) =>
                        setRepoUrls((prev) => ({ ...prev, [proj.id]: val }))
                      }
                    />
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        submittingProjectId === proj.id && styles.disabled,
                      ]}
                      onPress={() => handleSubmitProject(proj.id)}
                      disabled={submittingProjectId === proj.id}
                    >
                      <Text style={styles.primaryBtnText}>
                        {submittingProjectId === proj.id
                          ? 'Submitting...'
                          : 'SUBMIT GITHUB REPO'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  subTabsScroll: {
    maxHeight: 54,
    marginTop: 10,
  },
  subTabsContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  pillTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  pillTabActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  pillTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  pillTabTextActive: { color: COLORS.white },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 8,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textTransform: 'capitalize',
  },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.bgElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accentOlive,
    borderRadius: 999,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: { fontSize: 12, color: COLORS.textMuted },
  deleteLink: { fontSize: 12, fontWeight: '700', color: COLORS.dangerText },
  bodyText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  skillLine: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  skillLabel: { fontWeight: '700', color: COLORS.textPrimary },
  rowInputs: { flexDirection: 'row', gap: 8 },
  flex2: { flex: 2 },
  flex1: { flex: 1 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    backgroundColor: '#FFFEFC',
    fontSize: 13.5,
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  primaryBtn: {
    backgroundColor: COLORS.textPrimary,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  disabled: { opacity: 0.6 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  typePillActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  typePillText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  typePillTextActive: { color: COLORS.white },
  emptyCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  emptyBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
