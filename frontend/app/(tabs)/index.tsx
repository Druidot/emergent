import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import ThemePanel from '../../src/components/ThemePanel';
import FeatureCard from '../../src/components/FeatureCard';
import DemoModal from '../../src/components/DemoModal';
import {
  Network, Loader, CheckCircle,
  Mail, Phone, MessageCircle, Voicemail,
  Calendar, Search, FileText, Mic,
  Plane, Receipt, Globe, Languages,
} from 'lucide-react-native';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const ICON_MAP: Record<string, any> = {
  mail: Mail, phone: Phone, 'message-circle': MessageCircle, voicemail: Voicemail,
  calendar: Calendar, search: Search, 'file-text': FileText, mic: Mic,
  plane: Plane, receipt: Receipt, globe: Globe, languages: Languages,
};

interface Negotiation {
  id: string;
  label: string;
  status: string;
  color: string;
}

interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  section: string;
}

export default function CommandCenter() {
  const { colors } = useTheme();
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalFeature, setModalFeature] = useState('');

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/dashboard`)
      .then(r => r.json())
      .then(data => {
        setNegotiations(data.negotiations || []);
        setFeatures(data.features || []);
      })
      .catch(() => {
        // Fallback static data
        setNegotiations([
          { id: '1', label: "Meeting: Acme Corp (Talking to Sarah's AI)", status: 'active', color: '#F59E0B' },
          { id: '2', label: 'Flight: BA-294 Confirmed', status: 'confirmed', color: '#10B981' },
        ]);
        setFeatures([
          { id: 'email', title: 'Email Manager', description: 'Auto-responses & priority sorting.', icon: 'mail', section: 'Communication Suite' },
          { id: 'call', title: 'Call Handler', description: 'Screening & transcription.', icon: 'phone', section: 'Communication Suite' },
          { id: 'message', title: 'Message Manager', description: 'Unified chat inbox.', icon: 'message-circle', section: 'Communication Suite' },
          { id: 'voicemail', title: 'Voicemail AI', description: 'Audio-to-task conversion.', icon: 'voicemail', section: 'Communication Suite' },
          { id: 'calendar', title: 'Smart Calendar', description: 'Slot optimization.', icon: 'calendar', section: 'Scheduling & Documents' },
          { id: 'rag', title: 'RAG Search', description: 'Deep document query.', icon: 'search', section: 'Scheduling & Documents' },
          { id: 'doc', title: 'Doc Processing', description: 'Extracts key info.', icon: 'file-text', section: 'Scheduling & Documents' },
          { id: 'transcription', title: 'Transcription', description: 'Multi-speaker ID.', icon: 'mic', section: 'Scheduling & Documents' },
          { id: 'travel', title: 'Travel Planning', description: 'Flight/Hotel booking.', icon: 'plane', section: 'Business & AI' },
          { id: 'expense', title: 'Expense Tracking', description: 'OCR receipt scanning.', icon: 'receipt', section: 'Business & AI' },
          { id: 'research', title: 'Research Assistant', description: 'Web verification & synthesis.', icon: 'globe', section: 'Business & AI' },
          { id: 'translation', title: 'Translation', description: '100+ Languages.', icon: 'languages', section: 'Business & AI' },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const sections = ['Communication Suite', 'Scheduling & Documents', 'Business & AI'];

  const openDemo = (name: string) => {
    setModalFeature(name);
    setModalVisible(true);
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
        {/* Theme Panel */}
        <ThemePanel />

        {/* Live Negotiations */}
        <View testID="live-negotiations" style={[styles.agentHub, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.hubTitleRow}>
            <Network size={16} color={colors.accent} />
            <Text style={[styles.hubTitle, { color: colors.textPrimary }]}>Live Negotiations</Text>
          </View>
          <View style={styles.negoRow}>
            {negotiations.map((n) => (
              <View key={n.id} style={[styles.negoPill, { borderColor: n.color }]}>
                {n.status === 'active' ? (
                  <Loader size={12} color={n.color} />
                ) : (
                  <CheckCircle size={12} color={n.color} />
                )}
                <Text style={[styles.negoText, { color: n.color }]} numberOfLines={1}>{n.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Feature Sections */}
        {sections.map((section) => (
          <View key={section}>
            <Text style={[styles.sectionHeader, { color: colors.textSecondary, borderBottomColor: colors.border }]}>
              {section}
            </Text>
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
                    onPress={() => openDemo(f.title)}
                  />
                );
              })}
            </View>
          </View>
        ))}

        <View style={{ height: 20 }} />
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
  agentHub: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  hubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  hubTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  negoRow: {
    gap: 8,
  },
  negoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  negoText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    borderBottomWidth: 1,
    paddingBottom: 8,
    marginBottom: 12,
    marginTop: 8,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
