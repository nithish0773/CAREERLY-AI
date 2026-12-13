import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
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
  AssessmentAttemptItem,
  DailyClassItem,
  LearningRoadmapData,
  RoadmapTaskItem,
  RoadmapWeekData,
  TabKey,
  WeeklyAssessmentItem,
} from '../types/mobile';

interface RoadmapScreenProps {
  hasSkillGap: boolean;
  companyName: string;
  roleTitle: string;
  missingSkills: string[];
  roadmap: LearningRoadmapData | null;
  roadmapWeeks: RoadmapWeekData[];
  tasks: RoadmapTaskItem[];
  assessments: WeeklyAssessmentItem[];
  attempts: AssessmentAttemptItem[];
  togglingTaskId: string | null;
  refreshing: boolean;
  onRefresh: () => void;
  onToggleTask: (task: RoadmapTaskItem) => void;
  onDataChanged: () => Promise<void>;
  onNavigate: (tab: TabKey) => void;
}

type RoadmapSubTab = 'plan' | 'assessments';

export function RoadmapScreen({
  hasSkillGap,
  companyName,
  roleTitle,
  missingSkills,
  roadmap,
  roadmapWeeks,
  tasks,
  assessments,
  attempts,
  togglingTaskId,
  refreshing,
  onRefresh,
  onToggleTask,
  onDataChanged,
  onNavigate,
}: RoadmapScreenProps) {
  const [subTab, setSubTab] = useState<RoadmapSubTab>('plan');
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const unlockedWeek = roadmap?.unlocked_week ?? 1;
  const isAllDone = Boolean(roadmap?.is_completed);
  const [selectedWeek, setSelectedWeek] = useState<number>(
    isAllDone ? 1 : unlockedWeek,
  );
  const [selectedClass, setSelectedClass] = useState<DailyClassItem | null>(
    null,
  );
  const [generatingAssessment, setGeneratingAssessment] = useState(false);
  const [submittingAssessment, setSubmittingAssessment] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const pct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const isWeekLocked = (wk: number) => !isAllDone && wk !== unlockedWeek;
  const activeWeekData =
    roadmapWeeks.find((w) => w.week_number === selectedWeek) ?? null;
  const weekTasks = tasks.filter((t) => t.week_number === selectedWeek);
  const allWeekTasksDone =
    weekTasks.length === 0 || weekTasks.every((t) => t.is_completed);

  const activeAssessment =
    assessments.find((a) => a.week_number === selectedWeek) ?? null;

  const handleGenerateRoadmap = async () => {
    if (!hasSkillGap) {
      Alert.alert(
        'Skill Gap Required',
        'Complete Skill Gap Analysis first to unlock Week 1 of your personalized roadmap.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Go to Skill Gap', onPress: () => onNavigate('career') },
        ],
      );
      return;
    }
    setGeneratingRoadmap(true);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'generate_roadmap',
          companyName,
          roleTitle,
          missingSkills,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      setSelectedWeek(1);
      await onDataChanged();
      Alert.alert(
        'Week 1 Unlocked',
        `Your personalized 5-week roadmap for ${roleTitle} is ready. Week 1 is now active!`,
      );
    } catch (err) {
      Alert.alert(
        'Generation failed',
        err instanceof Error ? err.message : 'Could not generate roadmap.',
      );
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const handleGenerateAssessment = async () => {
    if (!roadmap) {
      Alert.alert('Roadmap required', 'Generate your 5-week roadmap first.');
      return;
    }
    if (!allWeekTasksDone) {
      Alert.alert(
        'Daily Classes Pending',
        `Complete all daily classes in Week ${selectedWeek} before unlocking the Week ${selectedWeek} Assessment.`,
      );
      return;
    }
    setGeneratingAssessment(true);
    try {
      const weekTopics =
        activeWeekData?.topics ??
        weekTasks.map((t) => t.topic || t.title).filter(Boolean);

      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'generate_assessment',
          roadmapId: roadmap.id,
          weekNumber: selectedWeek,
          weekTitle: activeWeekData?.title || `Week ${selectedWeek}`,
          topics: weekTopics,
          force: true,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      setAnswers({});
      await onDataChanged();
    } catch (err) {
      Alert.alert(
        'Failed',
        err instanceof Error ? err.message : 'Could not generate assessment.',
      );
    } finally {
      setGeneratingAssessment(false);
    }
  };

  const handleEvaluateAssessment = async () => {
    if (!activeAssessment) return;
    setSubmittingAssessment(true);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'evaluate_assessment',
          assessmentId: activeAssessment.id,
          answers,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      await onDataChanged();
      const score = Number(data?.attempt?.score ?? 0);
      const passed = Boolean(data?.passed);
      const passingScore = Number(data?.passingScore ?? 70);
      const nextWk = data?.roadmap?.unlocked_week;
      const doneAll = Boolean(data?.roadmap?.is_completed);

      if (!passed) {
        Alert.alert(
          'Assessment Not Passed',
          `Your score: ${score}%. You need at least ${passingScore}% to pass. Week ${selectedWeek} remains unlocked. Review your weak areas and try again.`,
        );
      } else if (doneAll) {
        Alert.alert(
          '5-Week Program Completed!',
          `Congratulations! You scored ${score}%. All 5 weeks are completed. AI Mock Interview and Certificate eligibility are now unlocked!`,
        );
      } else {
        Alert.alert(
          'Assessment Passed!',
          `Congratulations! Your score: ${score}%. Week ${nextWk ?? selectedWeek} is now unlocked. Your Resume Builder has been updated.`,
        );
        if (nextWk && nextWk > selectedWeek) setSelectedWeek(nextWk);
      }
    } catch (err) {
      Alert.alert(
        'Evaluation failed',
        err instanceof Error ? err.message : 'Could not evaluate assessment.',
      );
    } finally {
      setSubmittingAssessment(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.segmentWrap}>
        {(
          [
            { key: 'plan', label: '5-Week LMS' },
            { key: 'assessments', label: 'Weekly Quiz' },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setSubTab(tab.key)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.segmentText,
                  active && styles.segmentTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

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
        {/* Header Card */}
        <View style={styles.headerCard}>
          <Text style={styles.eyebrow}>
            {isAllDone
              ? 'ALL 5 WEEKS COMPLETED • REVISION UNLOCKED'
              : roadmap
                ? `ACTIVE: WEEK ${unlockedWeek} OF 5`
                : '5-WEEK PROGRESSIVE ROADMAP'}
          </Text>
          <Text style={styles.title}>
            {roadmap ? roadmap.title : 'Roadmap Locked Until Skill Gap Analysis'}
          </Text>
          {roadmap ? (
            <>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%` }]} />
              </View>
              <Text style={styles.meta}>
                {completedCount} / {tasks.length} daily classes completed ({pct}%)
              </Text>
            </>
          ) : (
            <Text style={styles.meta}>
              {hasSkillGap
                ? `Skill Gap complete for ${roleTitle}. Generate your 5-week roadmap to unlock Week 1.`
                : 'Run Skill Gap Analysis in the Career tab first to unlock Week 1.'}
            </Text>
          )}

          <TouchableOpacity
            style={[styles.heroBtn, generatingRoadmap && styles.disabled]}
            onPress={handleGenerateRoadmap}
            disabled={generatingRoadmap}
            activeOpacity={0.85}
          >
            {generatingRoadmap ? (
              <ActivityIndicator color={COLORS.darkSurface} />
            ) : (
              <Text style={styles.heroBtnText}>
                {!hasSkillGap
                  ? 'COMPLETE SKILL GAP FIRST'
                  : roadmap
                    ? 'REGENERATE AI ROADMAP'
                    : 'UNLOCK WEEK 1 & GENERATE ROADMAP'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Week Selector Pills */}
        {roadmap && (
          <View style={styles.weekPills}>
            {[1, 2, 3, 4, 5].map((w) => {
              const locked = isWeekLocked(w);
              const done = roadmap.completed_weeks?.includes(w) ?? false;
              const active = selectedWeek === w;
              return (
                <TouchableOpacity
                  key={w}
                  style={[
                    styles.weekPill,
                    active && styles.weekPillActive,
                    locked && styles.weekPillLocked,
                  ]}
                  disabled={locked}
                  onPress={() => {
                    setSelectedWeek(w);
                    setSelectedClass(null);
                  }}
                >
                  <Text
                    style={[
                      styles.weekPillText,
                      active && styles.weekPillTextActive,
                    ]}
                  >
                    {locked ? `🔒 W${w}` : done ? `✓ W${w}` : `W${w}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {subTab === 'plan' && roadmap && (
          <>
            {/* Daily Learning Classes */}
            {activeWeekData && activeWeekData.daily_classes?.length > 0 && (
              <View style={styles.weekCard}>
                <Text style={styles.weekTitle}>
                  Week {selectedWeek}: {activeWeekData.title}
                </Text>
                {activeWeekData.ai_lesson ? (
                  <Text style={styles.taskTopic}>{activeWeekData.ai_lesson}</Text>
                ) : null}

                <Text style={styles.sectionSubLabel}>
                  Daily Learning Classes (Tap to read materials)
                </Text>
                {activeWeekData.daily_classes.map((cls, idx) => (
                  <TouchableOpacity
                    key={`${cls.day}-${idx}`}
                    style={styles.classCard}
                    onPress={() =>
                      setSelectedClass(
                        selectedClass?.title === cls.title ? null : cls,
                      )
                    }
                    activeOpacity={0.85}
                  >
                    <Text style={styles.taskDay}>{cls.day}</Text>
                    <Text style={styles.taskTitle}>{cls.title}</Text>
                    <Text style={styles.taskTopic}>{cls.summary}</Text>

                    {selectedClass?.title === cls.title && (
                      <View style={styles.lessonDetail}>
                        {cls.explanation ? (
                          <Text style={styles.lessonBody}>
                            {cls.explanation}
                          </Text>
                        ) : null}
                        {(cls.materials ?? []).length > 0 && (
                          <Text style={styles.lessonMeta}>
                            <Text style={styles.bold}>Materials: </Text>
                            {cls.materials?.join(' • ')}
                          </Text>
                        )}
                        {(cls.examples ?? []).length > 0 && (
                          <Text style={styles.lessonMeta}>
                            <Text style={styles.bold}>Examples: </Text>
                            {cls.examples?.join(' • ')}
                          </Text>
                        )}
                        {cls.exercise ? (
                          <Text style={styles.lessonMeta}>
                            <Text style={styles.bold}>Exercise: </Text>
                            {cls.exercise}
                          </Text>
                        ) : null}
                        {(cls.resources ?? []).map((r, rIdx) => (
                          <TouchableOpacity
                            key={rIdx}
                            onPress={() => Linking.openURL(r.url).catch(() => {})}
                          >
                            <Text style={styles.resourceLink}>
                              ↗ {r.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Completion Checkmarks */}
            {weekTasks.length > 0 && (
              <View style={styles.weekCard}>
                <Text style={styles.weekTitle}>
                  Week {selectedWeek} Daily Completion
                </Text>
                <Text style={styles.taskTopic}>
                  Tick each class only after studying and practicing it.
                </Text>
                {weekTasks.map((task) => {
                  const busy = togglingTaskId === task.id;
                  return (
                    <TouchableOpacity
                      key={task.id}
                      style={[
                        styles.taskRow,
                        task.is_completed && styles.taskRowCompleted,
                      ]}
                      onPress={() => onToggleTask(task)}
                      disabled={busy}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          task.is_completed && styles.checkboxChecked,
                        ]}
                      >
                        {task.is_completed && (
                          <Text style={styles.checkmark}>✓</Text>
                        )}
                      </View>
                      <View style={styles.taskBody}>
                        <Text style={styles.taskDay}>{task.day_label}</Text>
                        <Text
                          style={[
                            styles.taskTitle,
                            task.is_completed && styles.taskTitleCompleted,
                          ]}
                        >
                          {task.title}
                        </Text>
                        {task.practical_exercise ? (
                          <Text style={styles.taskTopic}>
                            {task.practical_exercise}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {allWeekTasksDone && (
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => setSubTab('assessments')}
                  >
                    <Text style={styles.primaryBtnText}>
                      OPEN WEEK {selectedWeek} ASSESSMENT →
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}

        {subTab === 'assessments' && roadmap && (
          <>
            <View style={styles.weekCard}>
              <Text style={styles.weekTitle}>
                Week {selectedWeek} Assessment
              </Text>
              <Text style={styles.taskTopic}>
                {allWeekTasksDone
                  ? 'All daily classes completed! Generate and submit your assessment to unlock the next week.'
                  : `Complete all daily classes in Week ${selectedWeek} first to unlock this assessment.`}
              </Text>

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  (!allWeekTasksDone || generatingAssessment) &&
                    styles.disabled,
                ]}
                onPress={handleGenerateAssessment}
                disabled={!allWeekTasksDone || generatingAssessment}
              >
                {generatingAssessment ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {activeAssessment
                      ? `REGENERATE WEEK ${selectedWeek} QUIZ`
                      : `GENERATE WEEK ${selectedWeek} ASSESSMENT`}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {activeAssessment && (
              <View style={styles.weekCard}>
                <Text style={styles.weekTitle}>{activeAssessment.title}</Text>
                {(activeAssessment.questions ?? []).map((q, idx) => (
                  <View key={q.id} style={styles.questionBox}>
                    <Text style={styles.questionPrompt}>
                      {idx + 1}. {q.question}
                    </Text>
                    {Array.isArray(q.options) && q.options.length > 0 ? (
                      <View style={styles.optionsWrap}>
                        {q.options.map((opt) => {
                          const picked = answers[q.id] === opt;
                          return (
                            <TouchableOpacity
                              key={opt}
                              style={[
                                styles.optionBtn,
                                picked && styles.optionBtnActive,
                              ]}
                              onPress={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: opt,
                                }))
                              }
                            >
                              <Text
                                style={[
                                  styles.optionText,
                                  picked && styles.optionTextActive,
                                ]}
                              >
                                {opt}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ) : (
                      <TextInput
                        style={styles.answerInput}
                        multiline
                        placeholder="Type your answer..."
                        placeholderTextColor={COLORS.textMuted}
                        value={answers[q.id] ?? ''}
                        onChangeText={(txt) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: txt }))
                        }
                      />
                    )}
                  </View>
                ))}

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    submittingAssessment && styles.disabled,
                  ]}
                  onPress={handleEvaluateAssessment}
                  disabled={submittingAssessment}
                >
                  {submittingAssessment ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      SUBMIT FOR AI GRADING
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {attempts.length > 0 && (
              <View style={styles.weekCard}>
                <Text style={styles.weekTitle}>Saved Assessment Results</Text>
                {attempts.map((a) => (
                  <View key={a.id} style={styles.attemptRow}>
                    <View style={styles.attemptHeader}>
                      <Text style={styles.taskTitle}>Score: {a.score}%</Text>
                      <Text style={styles.taskTopic}>
                        {new Date(a.created_at).toLocaleDateString()}
                      </Text>
                    </View>
                    {a.weak_areas.length > 0 && (
                      <Text style={styles.taskTopic}>
                        Focus: {a.weak_areas.join(', ')}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: COLORS.textPrimary },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  segmentTextActive: { color: COLORS.white },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  headerCard: {
    backgroundColor: COLORS.textPrimary,
    borderRadius: 18,
    padding: 18,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: COLORS.accentOlive,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 6,
    marginBottom: 12,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accentOlive,
    borderRadius: 999,
  },
  meta: { fontSize: 12.5, color: '#D3C8B8', lineHeight: 18 },
  heroBtn: {
    marginTop: 14,
    backgroundColor: COLORS.accentOlive,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBtnText: {
    color: COLORS.darkSurface,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  weekPills: { flexDirection: 'row', gap: 6 },
  weekPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
  },
  weekPillActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  weekPillLocked: { opacity: 0.55 },
  weekPillText: { fontSize: 11.5, fontWeight: '800', color: COLORS.textPrimary },
  weekPillTextActive: { color: COLORS.white },
  weekCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 10,
  },
  weekTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  sectionSubLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentOliveDark,
    marginTop: 4,
  },
  classCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  lessonDetail: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    gap: 6,
  },
  lessonBody: { fontSize: 12.5, color: COLORS.textPrimary, lineHeight: 18 },
  lessonMeta: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 17 },
  bold: { fontWeight: '700', color: COLORS.textPrimary },
  resourceLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentOliveDark,
    marginTop: 2,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  taskRowCompleted: { opacity: 0.72 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.accentOliveDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: COLORS.bgSurface,
  },
  checkboxChecked: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  checkmark: { color: COLORS.white, fontSize: 12, fontWeight: '900' },
  taskBody: { flex: 1 },
  taskDay: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.accentOliveDark,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  taskTitleCompleted: { textDecorationLine: 'line-through' },
  taskTopic: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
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
  disabled: { opacity: 0.55 },
  questionBox: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  questionPrompt: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  optionsWrap: { gap: 6 },
  optionBtn: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  optionBtnActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  optionText: { fontSize: 12.5, color: COLORS.textPrimary, fontWeight: '600' },
  optionTextActive: { color: COLORS.white },
  answerInput: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 10,
    padding: 10,
    backgroundColor: COLORS.bgSurface,
    color: COLORS.textPrimary,
    textAlignVertical: 'top',
    fontSize: 13,
  },
  attemptRow: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bgElevated,
    gap: 4,
  },
  attemptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
