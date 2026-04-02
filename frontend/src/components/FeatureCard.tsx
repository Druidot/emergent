import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface Props {
  icon: React.ReactNode;
  title: string;
  description: string;
  onPress: () => void;
  testID?: string;
}

export default function FeatureCard({ icon, title, description, onPress, testID }: Props) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.7}
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
        {icon}
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>{title}</Text>
      <Text style={[styles.desc, { color: colors.textSecondary }]} numberOfLines={1}>{description}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    marginBottom: 10,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  desc: {
    fontSize: 12,
  },
});
