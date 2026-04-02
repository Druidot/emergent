import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme, ACCENT_OPTIONS } from '../context/ThemeContext';
import { Sun, Moon } from 'lucide-react-native';

export default function ThemePanel() {
  const { isDark, toggleTheme, colors, accentIndex, setAccentIndex } = useTheme();

  return (
    <View testID="theme-panel" style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>THEME & COLOR</Text>
      <View style={styles.row}>
        <TouchableOpacity
          testID="theme-toggle-btn"
          activeOpacity={0.7}
          onPress={toggleTheme}
          style={[styles.toggleBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
        >
          {isDark ? <Moon size={16} color={colors.accent} /> : <Sun size={16} color={colors.accent} />}
          <Text style={[styles.toggleText, { color: colors.textPrimary }]}>
            {isDark ? 'Dark Mode' : 'Light Mode'}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.colorRow}>
        {ACCENT_OPTIONS.map((opt, i) => (
          <TouchableOpacity
            key={i}
            testID={`accent-color-${opt.name.toLowerCase()}`}
            onPress={() => setAccentIndex(i)}
            style={[
              styles.dot,
              { backgroundColor: opt.color, borderColor: i === accentIndex ? '#FFFFFF' : 'transparent' },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  row: {
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2.5,
  },
});
