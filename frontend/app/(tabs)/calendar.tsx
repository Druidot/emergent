import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import DemoModal from '../../src/components/DemoModal';
import { Sparkles } from 'lucide-react-native';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface CalendarEvent {
  id: string;
  time: string;
  title: string;
  subtitle: string;
  accent_override?: string;
}

export default function CalendarScreen() {
  const { colors } = useTheme();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalFeature, setModalFeature] = useState('');

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/calendar`)
      .then(r => r.json())
      .then(data => setEvents(data.events || []))
      .catch(() => {
        setEvents([
          { id: '1', time: '09:00 AM', title: 'Team Standup', subtitle: 'Zoom Room A' },
          { id: '2', time: '10:30 AM', title: 'Client Call: TechSoft', subtitle: 'Negotiation Phase' },
          { id: '3', time: '01:00 PM', title: 'Lunch with Sarah', subtitle: 'Rescheduled by Agent' },
          { id: '4', time: '03:00 PM', title: 'Deep Work Block', subtitle: 'Do Not Disturb Active', accent_override: '#F59E0B' },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const openDemo = (name: string) => {
    setModalFeature(name);
    setModalVisible(true);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Calendar View" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Calendar View" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.calContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.calHeader}>
            <Text style={[styles.calTitle, { color: colors.textPrimary }]}>Today's Schedule</Text>
            <TouchableOpacity
              testID="auto-optimize-btn"
              activeOpacity={0.7}
              onPress={() => openDemo('Auto-Schedule')}
              style={[styles.optimizeBtn, { backgroundColor: colors.accent }]}
            >
              <Sparkles size={14} color="#FFF" />
              <Text style={styles.optimizeBtnText}>Auto-Optimize</Text>
            </TouchableOpacity>
          </View>

          {events.map((evt) => {
            const borderColor = evt.accent_override || colors.accent;
            return (
              <TouchableOpacity
                key={evt.id}
                testID={`calendar-event-${evt.id}`}
                activeOpacity={0.7}
                onPress={() => openDemo('Meeting Details')}
                style={styles.eventRow}
              >
                <Text style={[styles.timeText, { color: colors.textSecondary }]}>{evt.time}</Text>
                <View style={[styles.eventCard, { backgroundColor: colors.surfaceElevated, borderLeftColor: borderColor }]}>
                  <Text style={[styles.eventTitle, { color: colors.textPrimary }]}>{evt.title}</Text>
                  <Text style={[styles.eventSubtitle, { color: colors.textSecondary }]}>{evt.subtitle}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <DemoModal visible={modalVisible} featureName={modalFeature} onClose={() => setModalVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  calContainer: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  calTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  optimizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  optimizeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  eventRow: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 12,
  },
  timeText: {
    width: 72,
    fontSize: 13,
    fontFamily: 'monospace',
    paddingTop: 10,
    textAlign: 'right',
  },
  eventCard: {
    flex: 1,
    borderLeftWidth: 3,
    borderRadius: 10,
    padding: 12,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  eventSubtitle: {
    fontSize: 12,
  },
});
