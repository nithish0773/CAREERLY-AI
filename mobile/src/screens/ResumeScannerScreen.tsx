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
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { supabase } from '../lib/supabase';
import { COLORS } from '../theme/colors';
import {
  computeJobDescriptionMatch,
  readPickedResumeFile,
} from '../utils/resumeParser';
import type {
  ResumeBuilderContent,
  ResumeData,
  ResumeSuggestionItem,
  ResumeVersionItem,
} from '../types/mobile';

interface ResumeScannerScreenProps {
  userId: string;
  userEmail: string;
  userName: string;
  targetRole: string;
  resumes: ResumeData[];
  resumeVersions: ResumeVersionItem[];
  resumeSuggestions: ResumeSuggestionItem[];
  refreshing: boolean;
  onRefresh: () => void;
  onResumeAnalyzed: () => Promise<void>;
}

type ResumeSubTab = 'scanner' | 'history' | 'builder';

interface PickedDocState {
  name: string;
  uri: string;
  mimeType: string;
  size: number;
  bytes: Uint8Array;
}

export function ResumeScannerScreen({
  userId,
  userEmail,
  userName,
  targetRole,
  resumes,
  resumeVersions,
  resumeSuggestions,
  refreshing,
  onRefresh,
  onResumeAnalyzed,
}: ResumeScannerScreenProps) {
  const [subTab, setSubTab] = useState<ResumeSubTab>('scanner');
  const [selectedResume, setSelectedResume] = useState<ResumeData | null>(
    resumes[0] ?? null,
  );

  // Picker & extraction state
  const [pickedDoc, setPickedDoc] = useState<PickedDocState | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [showExtractedPreview, setShowExtractedPreview] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Edit extracted info state
  const [editing, setEditing] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEducation, setEditEducation] = useState('');
  const [editExperience, setEditExperience] = useState('');
  const [editSkillsText, setEditSkillsText] = useState('');

  // Resume Builder state
  const latestVersion = resumeVersions[0] ?? null;
  const activeResume = selectedResume ?? resumes[0] ?? null;
  const [builderSummary, setBuilderSummary] = useState(
    latestVersion?.content.summary ?? '',
  );
  const [builderEducation, setBuilderEducation] = useState(
    latestVersion?.content.education ?? activeResume?.education ?? '',
  );
  const [builderExperience, setBuilderExperience] = useState(
    latestVersion?.content.experience ?? activeResume?.experience ?? '',
  );
  const [builderSkills, setBuilderSkills] = useState(
    (latestVersion?.content.technical_skills ?? activeResume?.skills ?? []).join(', '),
  );
  const [builderProjects, setBuilderProjects] = useState(
    (latestVersion?.content.projects ?? activeResume?.projects_summary ?? []).join('\n'),
  );
  const [savingVersion, setSavingVersion] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const jdMatch = computeJobDescriptionMatch(
    extractedText || `${activeResume?.experience ?? ''} ${activeResume?.education ?? ''}`,
    activeResume?.skills ?? [],
    jobDescription,
  );

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      if (asset.size && asset.size > 5 * 1024 * 1024) {
        Alert.alert('File too large', 'Please select a file under 5 MB.');
        return;
      }

      const { bytes, extractedText: text } = await readPickedResumeFile(
        asset.uri,
        asset.name,
        asset.mimeType,
      );

      setPickedDoc({
        name: asset.name,
        uri: asset.uri,
        mimeType: asset.mimeType || 'application/pdf',
        size: asset.size ?? bytes.length,
        bytes,
      });
      setExtractedText(text);
      setShowExtractedPreview(true);

      if (text.length < 40) {
        Alert.alert(
          'Limited text extracted',
          'This file may be image-based or compressed. You can review or paste your resume text in the preview box before analyzing.',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not read document.';
      Alert.alert('File error', msg);
    }
  };

  const handlePreviewPickedFile = async () => {
    if (!pickedDoc) return;
    try {
      const file = new File(pickedDoc.uri);
      await file.preview({ mimeType: pickedDoc.mimeType, title: pickedDoc.name });
    } catch {
      Alert.alert('Preview unavailable', 'No viewer app is available for this file type.');
    }
  };

  const handleAnalyzeResume = async () => {
    if (!pickedDoc) {
      Alert.alert('No file selected', 'Please choose a PDF, DOCX, or TXT resume first.');
      return;
    }
    if (extractedText.trim().length < 40) {
      Alert.alert(
        'Resume text required',
        'At least 40 characters of resume text are required for ATS analysis.',
      );
      return;
    }

    setAnalyzing(true);
    try {
      const safeName = pickedDoc.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${userId}/${Date.now()}_${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from('resumes')
        .upload(filePath, pickedDoc.bytes, {
          contentType: pickedDoc.mimeType,
          upsert: false,
        });

      if (uploadErr) {
        throw new Error(`Storage upload failed: ${uploadErr.message}`);
      }

      const { data, error: fnErr } = await supabase.functions.invoke('analyze-resume', {
        body: {
          fileName: pickedDoc.name,
          filePath,
          resumeText: extractedText.trim(),
        },
      });

      if (fnErr) {
        throw new Error(fnErr.message);
      }
      if (data?.error) {
        throw new Error(String(data.error));
      }

      const saved = data?.resume as ResumeData | undefined;
      if (saved) {
        setSelectedResume(saved);
      }
      setPickedDoc(null);
      setShowExtractedPreview(false);
      await onResumeAnalyzed();
      Alert.alert('Analysis complete', 'Your resume was scanned and saved with Gemini AI.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resume analysis failed.';
      Alert.alert('Analysis failed', msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const startEditing = (row: ResumeData) => {
    setEditName(row.extracted_name ?? '');
    setEditEducation(row.education ?? '');
    setEditExperience(row.experience ?? '');
    setEditSkillsText((row.skills ?? []).join(', '));
    setEditing(true);
  };

  const handleSaveEdits = async () => {
    if (!activeResume) return;
    setSavingEdits(true);
    try {
      const parsedSkills = editSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const { data, error } = await supabase
        .from('resumes')
        .update({
          extracted_name: editName.trim() || null,
          education: editEducation.trim() || null,
          experience: editExperience.trim() || null,
          skills: parsedSkills,
        })
        .eq('id', activeResume.id)
        .eq('user_id', userId)
        .select('*')
        .single();

      if (error) throw error;

      if (parsedSkills.length > 0) {
        await supabase.from('skills').upsert(
          parsedSkills.map((name) => ({
            user_id: userId,
            name,
            proficiency: 70,
            category: 'basic',
            source: 'resume',
          })),
          { onConflict: 'user_id,name', ignoreDuplicates: true },
        );
      }

      setSelectedResume(data as ResumeData);
      setEditing(false);
      await onResumeAnalyzed();
      Alert.alert('Saved', 'Resume details and skills updated in Supabase.');
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Could not save edits.');
    } finally {
      setSavingEdits(false);
    }
  };

  const handleExportReport = async () => {
    if (!activeResume) return;
    setExporting(true);
    try {
      const lines = [
        `CAREERLY-AI ATS RESUME REPORT`,
        `File: ${activeResume.file_name}`,
        `Date: ${new Date(activeResume.created_at).toLocaleString()}`,
        `ATS Score: ${activeResume.ats_score ?? 0}/100`,
        ``,
        `Candidate: ${activeResume.extracted_name || userName}`,
        `Education: ${activeResume.education || 'N/A'}`,
        `Experience: ${activeResume.experience || 'N/A'}`,
        ``,
        `Technical Skills: ${(activeResume.skills ?? []).join(', ') || 'None'}`,
        `Soft Skills: ${(activeResume.soft_skills ?? []).join(', ') || 'None'}`,
        `Missing Keywords: ${(activeResume.missing_skills ?? []).join(', ') || 'None'}`,
        ``,
        `Strengths:`,
        ...(activeResume.strengths ?? []).map((s) => `- ${s}`),
        ``,
        `Weaknesses:`,
        ...(activeResume.weaknesses ?? []).map((w) => `- ${w}`),
        ``,
        `Recommendations:`,
        ...(activeResume.suggestions ?? []).map((s) => `- ${s}`),
      ];

      const outFile = new File(
        Paths.cache,
        `careerly_ats_report_${Date.now()}.txt`,
      );
      outFile.write(lines.join('\n'));
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Saved locally', `Report written to ${outFile.uri}`);
        return;
      }
      await Sharing.shareAsync(outFile.uri, {
        mimeType: 'text/plain',
        dialogTitle: 'Export ATS Resume Report',
      });
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Unable to export report.');
    } finally {
      setExporting(false);
    }
  };

  const buildCurrentContent = (): ResumeBuilderContent => ({
    full_name: userName,
    email: userEmail,
    summary: builderSummary.trim(),
    education: builderEducation.trim(),
    technical_skills: builderSkills.split(',').map((s) => s.trim()).filter(Boolean),
    soft_skills: activeResume?.soft_skills ?? [],
    experience: builderExperience.trim(),
    projects: builderProjects.split('\n').map((p) => p.trim()).filter(Boolean),
    certifications: activeResume?.certifications ?? [],
    achievements: [],
  });

  const handleSaveBuilderVersion = async () => {
    setSavingVersion(true);
    try {
      const nextVer = (latestVersion?.version_number ?? 0) + 1;
      const content = buildCurrentContent();
      const { error } = await supabase.from('resume_versions').insert({
        user_id: userId,
        version_number: nextVer,
        change_summary: `Mobile update v${nextVer}`,
        content,
        previous_content: latestVersion?.content ?? null,
      });
      if (error) throw error;
      await onResumeAnalyzed();
      Alert.alert('Version saved', `Saved Resume Builder v${nextVer}.`);
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Unable to save version.');
    } finally {
      setSavingVersion(false);
    }
  };

  const handleGenerateSuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: {
          action: 'resume_suggestions',
          content: buildCurrentContent(),
          targetRole,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      await onResumeAnalyzed();
      Alert.alert('Suggestions ready', 'AI resume suggestions have been generated.');
    } catch (err) {
      Alert.alert('Failed', err instanceof Error ? err.message : 'Could not generate suggestions.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleSuggestionDecision = async (
    item: ResumeSuggestionItem,
    status: 'accepted' | 'rejected',
  ) => {
    await supabase
      .from('resume_suggestions')
      .update({ status })
      .eq('id', item.id)
      .eq('user_id', userId);

    if (status === 'accepted') {
      if (item.section === 'summary') setBuilderSummary(item.suggested_text);
      else if (item.section === 'experience') setBuilderExperience(item.suggested_text);
    }
    await onResumeAnalyzed();
  };

  const handleExportBuiltResume = async () => {
    try {
      const c = buildCurrentContent();
      const text = [
        c.full_name.toUpperCase(),
        c.email,
        '',
        'SUMMARY',
        c.summary || 'N/A',
        '',
        'EDUCATION',
        c.education || 'N/A',
        '',
        'TECHNICAL SKILLS',
        c.technical_skills.join(', ') || 'N/A',
        '',
        'EXPERIENCE',
        c.experience || 'N/A',
        '',
        'PROJECTS',
        ...c.projects.map((p) => `- ${p}`),
      ].join('\n');
      const outFile = new File(Paths.cache, `careerly_resume_${Date.now()}.txt`);
      outFile.write(text);
      await Sharing.shareAsync(outFile.uri, {
        mimeType: 'text/plain',
        dialogTitle: 'Export Resume',
      });
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Could not export resume.');
    }
  };

  const atsScore = activeResume?.ats_score ?? 0;

  return (
    <View style={styles.container}>
      {/* Sub-navigation */}
      <View style={styles.segmentWrap}>
        {(
          [
            { key: 'scanner', label: 'ATS Scanner' },
            { key: 'history', label: `History (${resumes.length})` },
            { key: 'builder', label: 'AI Builder' },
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
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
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
        {subTab === 'scanner' && (
          <>
            {/* Upload Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Upload & Scan Resume</Text>
              <Text style={styles.meta}>
                Supports PDF, DOCX, and TXT (max 5 MB). Stored privately in
                Supabase Storage and analyzed by Gemini AI.
              </Text>

              <TouchableOpacity
                style={styles.uploadBox}
                onPress={handlePickDocument}
                activeOpacity={0.8}
              >
                <Text style={styles.uploadTitle}>
                  {pickedDoc ? pickedDoc.name : 'Tap to Choose Resume File'}
                </Text>
                <Text style={styles.uploadSub}>
                  {pickedDoc
                    ? `${Math.round(pickedDoc.size / 1024)} KB • Tap to replace`
                    : 'PDF, DOCX, or TXT document'}
                </Text>
              </TouchableOpacity>

              {pickedDoc && (
                <View style={styles.rowActions}>
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={handlePreviewPickedFile}
                  >
                    <Text style={styles.outlineBtnText}>Preview File</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={() => setShowExtractedPreview((v) => !v)}
                  >
                    <Text style={styles.outlineBtnText}>
                      {showExtractedPreview ? 'Hide Text' : 'Review Text'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {showExtractedPreview && (
                <>
                  <Text style={styles.label}>
                    Extracted Resume Text (Editable Preview)
                  </Text>
                  <TextInput
                    style={[styles.input, styles.multiline]}
                    multiline
                    value={extractedText}
                    onChangeText={setExtractedText}
                    placeholder="Extracted resume text will appear here..."
                    placeholderTextColor={COLORS.textMuted}
                  />
                </>
              )}

              <Text style={styles.label}>
                Job Description (Optional — for Keyword Match %)
              </Text>
              <TextInput
                style={[styles.input, styles.multilineShort]}
                multiline
                value={jobDescription}
                onChangeText={setJobDescription}
                placeholder="Paste target job description to check keyword match..."
                placeholderTextColor={COLORS.textMuted}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, analyzing && styles.disabled]}
                onPress={handleAnalyzeResume}
                disabled={analyzing}
                activeOpacity={0.85}
              >
                {analyzing ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    ANALYZE RESUME WITH GEMINI AI
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* JD Keyword Match Card */}
            {jobDescription.trim().length > 0 && (
              <View style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardTitle}>Job Description Match</Text>
                  <View style={styles.scorePill}>
                    <Text style={styles.scorePillText}>
                      {jdMatch.matchPercentage}%
                    </Text>
                  </View>
                </View>
                {jdMatch.matchedKeywords.length > 0 && (
                  <Text style={styles.meta}>
                    <Text style={styles.bold}>Matched: </Text>
                    {jdMatch.matchedKeywords.join(', ')}
                  </Text>
                )}
                {jdMatch.missingKeywords.length > 0 && (
                  <Text style={styles.meta}>
                    <Text style={styles.bold}>Missing: </Text>
                    {jdMatch.missingKeywords.join(', ')}
                  </Text>
                )}
              </View>
            )}

            {/* Latest / Selected Scan Results */}
            {activeResume ? (
              <>
                <View style={styles.heroCard}>
                  <View style={styles.cardRow}>
                    <View>
                      <Text style={styles.heroEyebrow}>ATS SCORE</Text>
                      <Text style={styles.heroScore}>
                        {atsScore}
                        <Text style={styles.heroUnit}>/100</Text>
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.heroBtn}
                      onPress={handleExportReport}
                      disabled={exporting}
                    >
                      <Text style={styles.heroBtnText}>
                        {exporting ? 'Exporting...' : 'Export Report'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.darkTrack}>
                    <View style={[styles.darkFill, { width: `${atsScore}%` }]} />
                  </View>
                  <Text style={styles.heroCaption}>
                    {activeResume.file_name} •{' '}
                    {new Date(activeResume.created_at).toLocaleDateString()}
                  </Text>
                </View>

                {/* Skills & Missing Keywords */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Extracted Skills</Text>
                  <View style={styles.chipsWrap}>
                    {(activeResume.skills ?? []).map((sk) => (
                      <View key={sk} style={styles.chip}>
                        <Text style={styles.chipText}>{sk}</Text>
                      </View>
                    ))}
                  </View>

                  {(activeResume.missing_skills ?? []).length > 0 && (
                    <>
                      <Text style={[styles.cardTitle, styles.topGap]}>
                        Missing Keywords
                      </Text>
                      <View style={styles.chipsWrap}>
                        {activeResume.missing_skills.map((sk) => (
                          <View key={sk} style={styles.chipDanger}>
                            <Text style={styles.chipDangerText}>{sk}</Text>
                          </View>
                        ))}
                      </View>
                    </>
                  )}
                </View>

                {/* Strengths, Weaknesses, Suggestions */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Strengths</Text>
                  {(activeResume.strengths ?? []).map((s, idx) => (
                    <Text key={idx} style={styles.bullet}>
                      • {s}
                    </Text>
                  ))}

                  <Text style={[styles.cardTitle, styles.topGap]}>Weaknesses</Text>
                  {(activeResume.weaknesses ?? []).map((w, idx) => (
                    <Text key={idx} style={styles.bullet}>
                      • {w}
                    </Text>
                  ))}

                  <Text style={[styles.cardTitle, styles.topGap]}>
                    Recommendations
                  </Text>
                  {(activeResume.suggestions ?? []).map((s, idx) => (
                    <Text key={idx} style={styles.bullet}>
                      • {s}
                    </Text>
                  ))}
                </View>

                {/* Editable Extracted Profile */}
                <View style={styles.card}>
                  <View style={styles.cardRow}>
                    <Text style={styles.cardTitle}>Extracted Profile</Text>
                    {!editing && (
                      <TouchableOpacity
                        style={styles.outlineBtn}
                        onPress={() => startEditing(activeResume)}
                      >
                        <Text style={styles.outlineBtnText}>Edit Info</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {editing ? (
                    <>
                      <Text style={styles.label}>Extracted Name</Text>
                      <TextInput
                        style={styles.input}
                        value={editName}
                        onChangeText={setEditName}
                      />
                      <Text style={styles.label}>Education</Text>
                      <TextInput
                        style={styles.input}
                        value={editEducation}
                        onChangeText={setEditEducation}
                      />
                      <Text style={styles.label}>Experience</Text>
                      <TextInput
                        style={[styles.input, styles.multilineShort]}
                        multiline
                        value={editExperience}
                        onChangeText={setEditExperience}
                      />
                      <Text style={styles.label}>Skills (comma-separated)</Text>
                      <TextInput
                        style={styles.input}
                        value={editSkillsText}
                        onChangeText={setEditSkillsText}
                      />
                      <View style={styles.rowActions}>
                        <TouchableOpacity
                          style={styles.outlineBtn}
                          onPress={() => setEditing(false)}
                        >
                          <Text style={styles.outlineBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.primaryBtnFlex}
                          onPress={handleSaveEdits}
                          disabled={savingEdits}
                        >
                          <Text style={styles.primaryBtnText}>
                            {savingEdits ? 'Saving...' : 'Save Edits'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={styles.meta}>
                        <Text style={styles.bold}>Name: </Text>
                        {activeResume.extracted_name || 'N/A'}
                      </Text>
                      <Text style={styles.meta}>
                        <Text style={styles.bold}>Education: </Text>
                        {activeResume.education || 'N/A'}
                      </Text>
                      <Text style={styles.meta}>
                        <Text style={styles.bold}>Experience: </Text>
                        {activeResume.experience || 'N/A'}
                      </Text>
                    </>
                  )}
                </View>
              </>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>No Resume Scans Yet</Text>
                <Text style={styles.meta}>
                  Upload your resume above to run your first Gemini AI ATS scan.
                </Text>
              </View>
            )}
          </>
        )}

        {subTab === 'history' && (
          <>
            {resumes.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>No Scan History</Text>
                <Text style={styles.meta}>
                  Your scanned resumes and ATS scores will appear here.
                </Text>
              </View>
            ) : (
              resumes.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.card}
                  onPress={() => {
                    setSelectedResume(item);
                    setSubTab('scanner');
                  }}
                  activeOpacity={0.85}
                >
                  <View style={styles.cardRow}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.file_name}
                    </Text>
                    <View style={styles.scorePill}>
                      <Text style={styles.scorePillText}>
                        {item.ats_score ?? 0}/100
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.meta}>
                    Scanned {new Date(item.created_at).toLocaleString()}
                  </Text>
                  <Text style={styles.linkText}>Tap to view full ATS report →</Text>
                </TouchableOpacity>
              ))
            )}
          </>
        )}

        {subTab === 'builder' && (
          <>
            <View style={styles.card}>
              <View style={styles.cardRow}>
                <Text style={styles.cardTitle}>AI Resume Builder</Text>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={handleExportBuiltResume}
                >
                  <Text style={styles.outlineBtnText}>Export</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Professional Summary</Text>
              <TextInput
                style={[styles.input, styles.multilineShort]}
                multiline
                value={builderSummary}
                onChangeText={setBuilderSummary}
                placeholder="Write a concise career summary..."
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>Education</Text>
              <TextInput
                style={styles.input}
                value={builderEducation}
                onChangeText={setBuilderEducation}
                placeholder="Degree, University, Year"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>Experience</Text>
              <TextInput
                style={[styles.input, styles.multilineShort]}
                multiline
                value={builderExperience}
                onChangeText={setBuilderExperience}
                placeholder="Internships, roles, impact..."
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>Technical Skills (comma-separated)</Text>
              <TextInput
                style={styles.input}
                value={builderSkills}
                onChangeText={setBuilderSkills}
                placeholder="React, TypeScript, Node.js, SQL"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>Projects (one per line)</Text>
              <TextInput
                style={[styles.input, styles.multilineShort]}
                multiline
                value={builderProjects}
                onChangeText={setBuilderProjects}
                placeholder="Project name - brief impact"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.rowActions}>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={handleGenerateSuggestions}
                  disabled={loadingSuggestions}
                >
                  <Text style={styles.outlineBtnText}>
                    {loadingSuggestions ? 'Thinking...' : 'AI Suggestions'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryBtnFlex}
                  onPress={handleSaveBuilderVersion}
                  disabled={savingVersion}
                >
                  <Text style={styles.primaryBtnText}>
                    {savingVersion ? 'Saving...' : 'Save Version'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {resumeSuggestions.filter((s) => s.status === 'pending').length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Pending AI Suggestions</Text>
                {resumeSuggestions
                  .filter((s) => s.status === 'pending')
                  .map((s) => (
                    <View key={s.id} style={styles.suggestionBox}>
                      <Text style={styles.bold}>{s.section.toUpperCase()}</Text>
                      <Text style={styles.meta}>{s.suggested_text}</Text>
                      <Text style={styles.reasonText}>{s.reason}</Text>
                      <View style={styles.rowActions}>
                        <TouchableOpacity
                          style={styles.outlineBtn}
                          onPress={() => handleSuggestionDecision(s, 'rejected')}
                        >
                          <Text style={styles.outlineBtnText}>Reject</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.primaryBtnFlex}
                          onPress={() => handleSuggestionDecision(s, 'accepted')}
                        >
                          <Text style={styles.primaryBtnText}>Accept</Text>
                        </TouchableOpacity>
                      </View>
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
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 16,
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
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  meta: { fontSize: 12.5, color: COLORS.textSecondary, lineHeight: 18 },
  bold: { fontWeight: '700', color: COLORS.textPrimary },
  uploadBox: {
    marginTop: 6,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.accentOlive,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  uploadSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 6,
  },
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
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  multilineShort: { minHeight: 84, textAlignVertical: 'top' },
  primaryBtn: {
    backgroundColor: COLORS.textPrimary,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnFlex: {
    flex: 1,
    backgroundColor: COLORS.textPrimary,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12.5,
    letterSpacing: 0.8,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 12.5,
  },
  rowActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  disabled: { opacity: 0.6 },
  heroCard: {
    backgroundColor: COLORS.textPrimary,
    borderRadius: 18,
    padding: 18,
    gap: 10,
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
    marginTop: 2,
  },
  heroUnit: { fontSize: 16, color: COLORS.accentOlive },
  heroBtn: {
    backgroundColor: COLORS.accentOlive,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  heroBtnText: {
    color: COLORS.darkSurface,
    fontSize: 12,
    fontWeight: '800',
  },
  darkTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  darkFill: {
    height: '100%',
    backgroundColor: COLORS.accentOlive,
    borderRadius: 999,
  },
  heroCaption: { color: '#D3C8B8', fontSize: 11.5 },
  scorePill: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  scorePillText: {
    color: COLORS.successText,
    fontSize: 12,
    fontWeight: '800',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  chipDanger: {
    backgroundColor: COLORS.dangerBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  chipDangerText: { fontSize: 12, fontWeight: '700', color: COLORS.dangerText },
  topGap: { marginTop: 8 },
  bullet: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.accentOliveDark },
  suggestionBox: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  reasonText: { fontSize: 11.5, color: COLORS.textMuted, fontStyle: 'italic' },
});
