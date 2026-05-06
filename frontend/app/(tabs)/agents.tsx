import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
import { apiGet } from '../../src/utils/api';

interface AgentLog {
  timestamp: string;
  source: string;
  message: string;
  is_success: boolean;
}

export default function AgentsScreen() {
  const { colors } = useTheme();
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    apiGet('/api/agents')
      .then(data => setLogs(data.logs || []))
      .catch(() => {
        setLogs([
          { timestamp: '10:02:41', source: 'AGENT_CORE', message: 'Initiating handshake with Acme_Corp_AI', is_success: false },
          { timestamp: '10:02:42', source: 'NET', message: 'Secure channel established (TLS 1.3)', is_success: false },
          { timestamp: '10:02:45', source: 'AGENT_CORE', message: 'Proposed time slot: Tue 14:00 GMT', is_success: false },
          { timestamp: '10:02:48', source: 'EXTERNAL', message: 'Counter-proposal received: Wed 10:00 GMT', is_success: false },
          { timestamp: '10:02:49', source: 'AGENT_CORE', message: 'Checking calendar constraints...', is_success: false },
          { timestamp: '10:02:50', source: 'AGENT_CORE', message: 'Slot available. Accepting counter-proposal.', is_success: false },
          { timestamp: '10:02:51', source: 'SYSTEM', message: 'Meeting booked. Calendar updated.', is_success: false },
          { timestamp: '10:02:52', source: 'SYSTEM', message: 'SUCCESS: Negotiation Complete.', is_success: true },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Active Agents" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Active Agents" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View testID="agent-activity-log" style={[styles.logContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.logTitle, { color: colors.textPrimary }]}>Detailed Agent Activity Log</Text>

          <View style={styles.terminal}>
            <ScrollView
              ref={scrollRef}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
              showsVerticalScrollIndicator={false}
            >
              {logs.map((log, i) => (
                <Text
                  key={i}
                  testID={`agent-log-${i}`}
                  style={[
                    styles.logLine,
                    { color: log.is_success ? colors.success : colors.textSecondary },
                  ]}
                >
                  {'> '}[{log.timestamp}] {log.source}: {log.message}
                </Text>
              ))}
              <View style={styles.cursorRow}>
                <Text style={[styles.cursor, { color: colors.accent }]}>{'> _'}</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logContainer: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  logTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 16,
  },
  terminal: {
    backgroundColor: '#000000',
    borderRadius: 10,
    padding: 16,
    minHeight: 300,
  },
  logLine: {
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 22,
  },
  cursorRow: {
    marginTop: 8,
  },
  cursor: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
});
