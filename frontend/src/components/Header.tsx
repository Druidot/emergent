import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface Props {
  title: string;
}

export default function Header({ title }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <Text testID="page-title" style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <View testID="status-pill" style={[styles.pill, { borderColor: colors.success + '40' }]}>
        <View style={[styles.dot, { backgroundColor: colors.success, shadowColor: colors.success }]} />
        <Text style={[styles.pillText, { color: colors.success }]}>System Operational</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 52,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 4,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});
