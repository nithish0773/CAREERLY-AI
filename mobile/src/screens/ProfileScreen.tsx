import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { supabase } from '../lib/supabase';
import { COLORS } from '../theme/colors';
import type { CertificateData, ProfileData } from '../types/mobile';

interface ProfileScreenProps {
  displayName: string;
  email: string;
  avatarUrl: string | null;
  authProvider: string;
  profile: ProfileData | null;
  certificates: CertificateData[];
  certMilestones: {
    fiveWeeks: boolean;
    assessments: boolean;
    dailyClasses: boolean;
    resumeSaved: boolean;
  };
  onCertificateIssued: () => Promise<void>;
  saving: boolean;
  signingOut: boolean;
  onSaveProfile: (updates: {
    full_name: string;
    branch: string;
    semester: string;
    target_role: string;
    target_company: string;
    recruiter_visible: boolean;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileScreen({
  displayName,
  email,
  avatarUrl,
  authProvider,
  profile,
  certificates,
  certMilestones,
  onCertificateIssued,
  saving,
  signingOut,
  onSaveProfile,
  onSignOut,
}: ProfileScreenProps) {
  const [generatingCert, setGeneratingCert] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || displayName);
  const [branch, setBranch] = useState(profile?.branch || '');
  const [semester, setSemester] = useState(profile?.semester || '');
  const [targetRole, setTargetRole] = useState(profile?.target_role || '');
  const [targetCompany, setTargetCompany] = useState(
    profile?.target_company || '',
  );
  const [recruiterVisible, setRecruiterVisible] = useState(
    profile?.recruiter_visible ?? true,
  );

  useEffect(() => {
    setFullName(profile?.full_name || displayName);
    setBranch(profile?.branch || '');
    setSemester(profile?.semester || '');
    setTargetRole(profile?.target_role || '');
    setTargetCompany(profile?.target_company || '');
    setRecruiterVisible(profile?.recruiter_visible ?? true);
  }, [profile, displayName]);

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Missing name', 'Full name cannot be empty.');
      return;
    }
    await onSaveProfile({
      full_name: fullName.trim(),
      branch: branch.trim(),
      semester: semester.trim(),
      target_role: targetRole.trim(),
      target_company: targetCompany.trim(),
      recruiter_visible: recruiterVisible,
    });
  };

  const canIssueCert =
    certMilestones.fiveWeeks &&
    certMilestones.assessments &&
    certMilestones.dailyClasses &&
    certMilestones.resumeSaved;

  const handleGenerateCertificate = async () => {
    setGeneratingCert(true);
    try {
      const { data, error } = await supabase.functions.invoke('career-ai', {
        body: { action: 'generate_certificate' },
      });
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      await onCertificateIssued();
      Alert.alert(
        'Certificate Ready',
        'Your Course Completion Certificate has been issued!',
      );
    } catch (err) {
      Alert.alert(
        'Certificate locked',
        err instanceof Error ? err.message : 'Unable to generate certificate.',
      );
    } finally {
      setGeneratingCert(false);
    }
  };

  const handleExportCertificate = async (cert: CertificateData) => {
    try {
      const issued = new Date(cert.issued_at).toLocaleDateString();
      const text = [
        'CAREERLY-AI • OFFICIAL COURSE COMPLETION CERTIFICATE',
        '====================================================',
        `Student Name: ${cert.student_name}`,
        `Course: ${cert.course_title}`,
        `Readiness Score: ${cert.readiness_score}%`,
        `Issued Date: ${issued}`,
        `Verification ID: ${cert.certificate_code}`,
        'Status: VERIFIED COMPLETION',
      ].join('\n');
      const outFile = new File(
        Paths.cache,
        `careerly_certificate_${cert.certificate_code}.txt`,
      );
      outFile.write(text);
      await Sharing.shareAsync(outFile.uri, {
        mimeType: 'text/plain',
        dialogTitle: 'Share CAREERLY-AI Certificate',
      });
    } catch (err) {
      Alert.alert(
        'Export failed',
        err instanceof Error ? err.message : 'Unable to export certificate.',
      );
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Identity Card */}
      <View style={styles.identityCard}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
        )}
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.email}>{email}</Text>
        <View style={styles.pillsRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>
              {(profile?.role || 'student').toUpperCase()}
            </Text>
          </View>
          <View style={styles.pillMuted}>
            <Text style={styles.pillMutedText}>
              Signed in via {authProvider}
            </Text>
          </View>
        </View>
      </View>

      {/* Editable Career Profile */}
      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Career Profile</Text>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Your full name"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Branch / Department</Text>
        <TextInput
          style={styles.input}
          value={branch}
          onChangeText={setBranch}
          placeholder="e.g. Computer Science"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Semester / Year</Text>
        <TextInput
          style={styles.input}
          value={semester}
          onChangeText={setSemester}
          placeholder="e.g. 6th Semester"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Target Role</Text>
        <TextInput
          style={styles.input}
          value={targetRole}
          onChangeText={setTargetRole}
          placeholder="e.g. Full Stack Engineer"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Target Company</Text>
        <TextInput
          style={styles.input}
          value={targetCompany}
          onChangeText={setTargetCompany}
          placeholder="e.g. Google"
          placeholderTextColor={COLORS.textMuted}
        />

        <View style={styles.switchRow}>
          <View style={styles.switchLabelWrap}>
            <Text style={styles.switchTitle}>Recruiter Visibility</Text>
            <Text style={styles.switchSub}>
              Allow verified recruiters to view your profile
            </Text>
          </View>
          <Switch
            value={recruiterVisible}
            onValueChange={setRecruiterVisible}
            trackColor={{ false: COLORS.borderSubtle, true: COLORS.accentOlive }}
            thumbColor={COLORS.textPrimary}
          />
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.saveButtonText}>SAVE CHANGES</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Course Completion Certificate */}
      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Course Completion Certificate</Text>
        {[
          { label: 'Complete all 5 weeks', met: certMilestones.fiveWeeks },
          { label: 'Pass all 5 weekly assessments', met: certMilestones.assessments },
          { label: 'Finish all daily classes', met: certMilestones.dailyClasses },
          { label: 'Save AI Resume version', met: certMilestones.resumeSaved },
        ].map((m) => (
          <Text key={m.label} style={styles.milestoneText}>
            {m.met ? '✓' : '○'} {m.label}
          </Text>
        ))}

        <TouchableOpacity
          style={[
            styles.saveButton,
            (!canIssueCert || generatingCert) && styles.disabled,
          ]}
          onPress={handleGenerateCertificate}
          disabled={!canIssueCert || generatingCert}
          activeOpacity={0.85}
        >
          <Text style={styles.saveButtonText}>
            {generatingCert
              ? 'GENERATING...'
              : certificates.length > 0
                ? 'ISSUE / VIEW CERTIFICATE'
                : 'GENERATE CERTIFICATE'}
          </Text>
        </TouchableOpacity>

        {certificates.map((cert) => (
          <View key={cert.id} style={styles.certCard}>
            <Text style={styles.certTitle}>{cert.course_title}</Text>
            <Text style={styles.certMeta}>
              {cert.student_name} • ID: {cert.certificate_code}
            </Text>
            <Text style={styles.certMeta}>
              Issued {new Date(cert.issued_at).toLocaleDateString()} • Readiness:{' '}
              {cert.readiness_score}%
            </Text>
            <TouchableOpacity
              style={styles.exportCertBtn}
              onPress={() => handleExportCertificate(cert)}
            >
              <Text style={styles.exportCertText}>Export Certificate</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Sign Out Card */}
      <TouchableOpacity
        style={[styles.logoutButton, signingOut && styles.disabled]}
        onPress={onSignOut}
        disabled={signingOut}
        activeOpacity={0.85}
      >
        {signingOut ? (
          <ActivityIndicator color={COLORS.dangerText} />
        ) : (
          <Text style={styles.logoutText}>LOG OUT</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  identityCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2.5,
    borderColor: COLORS.accentOlive,
    marginBottom: 12,
  },
  avatarFallback: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.textPrimary,
    borderWidth: 2.5,
    borderColor: COLORS.accentOlive,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarInitials: {
    color: COLORS.accentOlive,
    fontSize: 26,
    fontWeight: '900',
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  email: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  pill: {
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    color: COLORS.accentOlive,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  pillMuted: {
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  pillMutedText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
    color: COLORS.textPrimary,
    backgroundColor: '#FFFEFC',
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    marginBottom: 14,
    gap: 12,
  },
  switchLabelWrap: { flex: 1 },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  switchSub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  saveButton: {
    backgroundColor: COLORS.textPrimary,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: COLORS.white,
    fontWeight: '800',
    letterSpacing: 1,
    fontSize: 13.5,
  },
  logoutButton: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: '#EBC1C1',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    color: COLORS.dangerText,
    fontWeight: '800',
    letterSpacing: 1,
    fontSize: 13.5,
  },
  milestoneText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  certCard: {
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.accentOlive,
    backgroundColor: COLORS.bgElevated,
    gap: 4,
  },
  certTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  certMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  exportCertBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  exportCertText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: '800',
  },
  disabled: { opacity: 0.65 },
});
