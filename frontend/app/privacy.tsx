import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../src/context/ThemeContext';
import { useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';

const SECTIONS = [
  { title: 'Information We Collect', body: 'AI Secretary collects the following data to provide its services:\n\n• Account Information: Email address and name (for authentication)\n• Calendar Events: Events you create, edit, or delete (stored locally in your database)\n• Drive Files: Files you upload (stored locally in your database)\n• Email Connector Credentials: SMTP/IMAP server details and encrypted passwords (stored locally with Fernet encryption)\n• AI Interactions: Text you submit for translation, research, summarization (processed locally via Ollama, never sent to cloud)' },
  { title: 'How We Use Your Data', body: '• Authentication: Your email and hashed password verify your identity\n• Calendar Management: Store and display your scheduled events\n• File Storage: Store and manage your uploaded documents\n• Email: Send and receive emails through your configured SMTP/IMAP accounts\n• AI Processing: All AI processing is done locally on-device/on-server using Ollama — your data never leaves your infrastructure' },
  { title: 'Data Storage & Security', body: '• All data is stored in your local MongoDB instance\n• Passwords are hashed using bcrypt (cost factor 12)\n• Email connector passwords are encrypted using Fernet symmetric encryption\n• JWT tokens expire after 7 days\n• API rate limiting prevents brute-force attacks\n• No data is transmitted to third-party cloud services' },
  { title: 'Third-Party Services', body: 'AI Secretary does NOT use any third-party analytics, advertising, or tracking services. The app operates entirely on your own infrastructure.\n\nThe only external connections made are:\n• SMTP/IMAP servers you configure for email (your chosen email provider)\n• Ollama AI engine (runs locally on your server)' },
  { title: 'Data Retention & Deletion', body: '• You can delete individual calendar events, drive files, and email connectors at any time\n• You can delete your entire account and all associated data from the Settings screen\n• Account deletion is permanent and irreversible\n• Upon account deletion, all your data (events, files, connectors, user record) is permanently removed from the database' },
  { title: 'Children\'s Privacy', body: 'AI Secretary is not intended for use by children under 13 years of age. We do not knowingly collect personal information from children under 13.' },
  { title: 'Changes to This Policy', body: 'We may update this privacy policy from time to time. Changes will be reflected within the app. Continued use of the app after changes constitutes acceptance of the updated policy.' },
  { title: 'Contact', body: 'For privacy inquiries, contact: support@ai-secretary.app' },
];

export default function PrivacyPolicyScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity testID="privacy-back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Privacy Policy</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>AI Secretary v9.0</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Privacy Policy — Last updated: July 2026</Text>

        <Text style={[styles.intro, { color: colors.textSecondary }]}>
          AI Secretary is designed with privacy-first principles. All data processing happens locally on your own infrastructure. No data is sent to external cloud services.
        </Text>

        {SECTIONS.map((s, i) => (
          <View key={i} style={[styles.section, { borderTopColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{s.title}</Text>
            <Text style={[styles.sectionBody, { color: colors.textSecondary }]}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  subtitle: { fontSize: 13, marginBottom: 16, fontFamily: 'monospace' },
  intro: { fontSize: 14, lineHeight: 22, marginBottom: 16 },
  section: { borderTopWidth: 1, paddingTop: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  sectionBody: { fontSize: 14, lineHeight: 22 },
});
