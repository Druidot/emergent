import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import ThemePanel from '../../src/components/ThemePanel';
import FeatureCard from '../../src/components/FeatureCard';
import AIModal from '../../src/components/AIModal';
import {
  Network, Loader, CheckCircle,
  Mail, Phone, MessageCircle, Voicemail,
  Calendar, Search, FileText, Mic,
  Plane, Receipt, Globe, Languages,
} from 'lucide-react-native';

import { apiGet } from '../../src/utils/api';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const ICON_MAP: Record<string, any> = {
  mail: Mail, phone: Phone, 'message-circle': MessageCircle, voicemail: Voicemail,
  calendar: Calendar, search: Search, 'file-text': FileText, mic: Mic,
  plane: Plane, receipt: Receipt, globe: Globe, languages: Languages,
};

interface Negotiation { id: string; label: string; status: string; color: string; }
interface Feature { id: string; title: string; description: string; icon: string; section: string; }

export default function CommandCenter() {
  const { colors } = useTheme();
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiVisible, setAiVisible] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState({ id: '', title: '' });
  const [aiStatus, setAiStatus] = useState<string>('checking');

  useEffect(() => {
    Promise.all([
      apiGet('/api/dashboard').catch(() => null),
      fetch(`${BACKEND_URL}/api/ai/status`).then(r => r.json()).catch(() => null),
    ]).then(([dashData, aiData]) => {
      if (dashData) {
        setNegotiations(dashData.negotiations || []);
        setFeatures(dashData.features || []);
      }
      setAiStatus(aiData?.status || 'offline');
    }).finally(() => setLoading(false));
  }, []);

  const sections = ['Communication Suite', 'Scheduling & Documents', 'Business & AI'];

  const openAI = (id: string, title: string) => {
    setSelectedFeature({ id, title });
    setAiVisible(true);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Command Center" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Command Center" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ThemePanel />

        {/* AI Status */}
        <View testID="ai-status-bar" style={[styles.aiStatusBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.aiDot, { backgroundColor: aiStatus === 'online' ? colors.success : colors.danger }]} />
          <Text style={[styles.aiStatusText, { color: colors.textSecondary }]}>
            Qwen 2.5 AI: {aiStatus === 'online' ? 'Online (Local)' : 'Offline'}
          </Text>
        </View>

        {/* Live Negotiations */}
        <View testID="live-negotiations" style={[styles.agentHub, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.hubTitleRow}>
            <Network size={16} color={colors.accent} />
            <Text style={[styles.hubTitle, { color: colors.textPrimary }]}>Live Negotiations</Text>
          </View>
          <View style={styles.negoRow}>
            {negotiations.map((n) => (
              <View key={n.id} style={[styles.negoPill, { borderColor: n.color }]}>
                {n.status === 'active' ? <Loader size={12} color={n.color} /> : <CheckCircle size={12} color={n.color} />}
                <Text style={[styles.negoText, { color: n.color }]} numberOfLines={1}>{n.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {sections.map((section) => (
          <View key={section}>
            <Text style={[styles.sectionHeader, { color: colors.textSecondary, borderBottomColor: colors.border }]}>{section}</Text>
            <View style={styles.featuresGrid}>
              {features.filter(f => f.section === section).map((f) => {
                const IconComp = ICON_MAP[f.icon] || Globe;
                return (
                  <FeatureCard
                    key={f.id}
                    testID={`feature-card-${f.id}`}
                    icon={<IconComp size={20} color={colors.accent} />}
                    title={f.title}
                    description={f.description}
                    onPress={() => openAI(f.id, f.title)}
                  />
                );
              })}
            </View>
          </View>
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>

      <AIModal visible={aiVisible} featureId={selectedFeature.id} featureTitle={selectedFeature.title} onClose={() => setAiVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  aiStatusBar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 12 },
  aiDot: { width: 8, height: 8, borderRadius: 4 },
  aiStatusText: { fontSize: 12, fontWeight: '600', fontFamily: 'monospace' },
  agentHub: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 16 },
  hubTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  hubTitle: { fontSize: 14, fontWeight: '700' },
  negoRow: { gap: 8 },
  negoPill: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  negoText: { fontSize: 12, fontWeight: '600', flex: 1 },
  sectionHeader: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.5, borderBottomWidth: 1, paddingBottom: 8, marginBottom: 12, marginTop: 8 },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
});
