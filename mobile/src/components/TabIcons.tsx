import React from 'react';
import { StyleSheet, View } from 'react-native';

interface IconProps {
  color: string;
  active?: boolean;
}

export function HomeTabIcon({ color }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.roof, { borderBottomColor: color }]} />
      <View style={[styles.houseBody, { borderColor: color }]} />
    </View>
  );
}

export function ResumeTabIcon({ color }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.docOuter, { borderColor: color }]}>
        <View style={[styles.docLine, { backgroundColor: color }]} />
        <View style={[styles.docLineShort, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

export function RoadmapTabIcon({ color }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.barWide, { backgroundColor: color }]} />
      <View style={[styles.barMid, { backgroundColor: color }]} />
      <View style={[styles.barShort, { backgroundColor: color }]} />
    </View>
  );
}

export function CareerTabIcon({ color }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.briefcaseHandle, { borderColor: color }]} />
      <View style={[styles.briefcaseBody, { borderColor: color }]} />
    </View>
  );
}

export function ProfileTabIcon({ color }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.avatarHead, { borderColor: color }]} />
      <View style={[styles.avatarShoulders, { borderColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roof: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginBottom: -1,
  },
  houseBody: {
    width: 12,
    height: 9,
    borderWidth: 2,
    borderTopWidth: 0,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  docOuter: {
    width: 14,
    height: 17,
    borderWidth: 2,
    borderRadius: 3,
    paddingHorizontal: 2,
    justifyContent: 'center',
    gap: 2.5,
  },
  docLine: {
    width: '100%',
    height: 2,
    borderRadius: 1,
  },
  docLineShort: {
    width: '70%',
    height: 2,
    borderRadius: 1,
  },
  barWide: {
    width: 16,
    height: 2.5,
    borderRadius: 2,
    marginBottom: 3,
  },
  barMid: {
    width: 12,
    height: 2.5,
    borderRadius: 2,
    alignSelf: 'flex-start',
    marginLeft: 3,
    marginBottom: 3,
  },
  barShort: {
    width: 16,
    height: 2.5,
    borderRadius: 2,
  },
  briefcaseHandle: {
    width: 8,
    height: 4,
    borderWidth: 1.8,
    borderBottomWidth: 0,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    marginBottom: -1,
  },
  briefcaseBody: {
    width: 16,
    height: 11,
    borderWidth: 2,
    borderRadius: 3,
  },
  avatarHead: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    marginBottom: 2,
  },
  avatarShoulders: {
    width: 15,
    height: 7,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
  },
});
