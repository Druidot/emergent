import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Modal, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import { Plus, Trash2, X, Mail, CheckCircle, XCircle, Send } from 'lucide-react-native';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Connector {
  id: string;
  email: string;
  provider: string;
  display_name: string;
  smtp_host: string;
  imap_host: string;
  connected: boolean;
  last_error: string;
}

const PROVIDERS = [
  { id: 'gmail', label: 'Gmail', hint: 'Use App Password (not regular password)' },
  { id: 'outlook', label: 'Outlook / Hotmail', hint: 'Use your regular password' },
  { id: 'yahoo', label: 'Yahoo Mail', hint: 'Use App Password' },
  { id: 'custom', label: 'Custom SMTP/IMAP', hint: 'Enter server details manually' },
];

export default function ConnectorsScreen() {
  const { colors } = useTheme();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [provider, setProvider] = useState('gmail');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [imapHost, setImapHost] = useState('');
  const [imapPort, setImapPort] = useState('993');
  const [saving, setSaving] = useState(false);

  const fetchConnectors = useCallback(async () => {
    try {
      const resp = await fetch(`${BACKEND_URL}/api/connectors`);
      const data = await resp.json();
      setConnectors(data.connectors || []);
    } catch { /* */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchConnectors(); }, [fetchConnectors]);

  const handleAdd = async () => {
    if (!email.trim() || !password.trim()) return;
    setSaving(true);
    try {
      const body: any = { email, password, provider };
      if (provider === 'custom') {
        body.smtp_host = smtpHost;
        body.smtp_port = parseInt(smtpPort) || 587;
        body.imap_host = imapHost;
        body.imap_port = parseInt(imapPort) || 993;
      }
      const resp = await fetch(`${BACKEND_URL}/api/connectors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (data.connected) {
        Alert.alert('Success', `Connected to ${email}`);
      } else {
        Alert.alert('Connection Issue', data.last_error || 'Could not connect. Check credentials.');
      }
      setFormVisible(false);
      setEmail('');
      setPassword('');
      fetchConnectors();
    } catch {
      Alert.alert('Error', 'Failed to save connector');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`${BACKEND_URL}/api/connectors/${id}`, { method: 'DELETE' });
    fetchConnectors();
  };

  const handleTest = async (id: string) => {
    const resp = await fetch(`${BACKEND_URL}/api/connectors/${id}/test`, { method: 'POST' });
    const data = await resp.json();
    Alert.alert(data.status === 'connected' ? 'Success' : 'Failed', data.message);
    fetchConnectors();
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Connectors" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Connectors" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Add email accounts via SMTP/IMAP to send and receive emails.
        </Text>

        {/* Add Connector Button */}
        <TouchableOpacity
          testID="add-connector-btn"
          onPress={() => setFormVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color="#FFF" />
          <Text style={styles.addBtnText}>Add Email Account</Text>
        </TouchableOpacity>

        {/* Connectors List */}
        {connectors.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Mail size={32} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No email accounts connected yet.{'\n'}Add one to start sending & receiving.
            </Text>
          </View>
        ) : (
          connectors.map((c) => (
            <View key={c.id} style={[styles.connectorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.connectorTop}>
                <View style={styles.connectorInfo}>
                  <View style={styles.statusRow}>
                    {c.connected ? (
                      <CheckCircle size={16} color={colors.success} />
                    ) : (
                      <XCircle size={16} color={colors.danger} />
                    )}
                    <Text style={[styles.connectorEmail, { color: colors.textPrimary }]}>{c.email}</Text>
                  </View>
                  <Text style={[styles.connectorProvider, { color: colors.textSecondary }]}>
                    {c.provider.toUpperCase()} • {c.smtp_host}
                  </Text>
                  {c.last_error ? (
                    <Text style={[styles.errorText, { color: colors.danger }]} numberOfLines={1}>{c.last_error}</Text>
                  ) : null}
                </View>
                <View style={styles.connectorActions}>
                  <TouchableOpacity testID={`test-connector-${c.id}`} onPress={() => handleTest(c.id)} style={[styles.testBtn, { borderColor: colors.accent }]}>
                    <Send size={12} color={colors.accent} />
                    <Text style={[styles.testBtnText, { color: colors.accent }]}>Test</Text>
                  </TouchableOpacity>
                  <TouchableOpacity testID={`delete-connector-${c.id}`} onPress={() => handleDelete(c.id)}>
                    <Trash2 size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Connector Form Modal */}
      <Modal transparent visible={formVisible} animationType="slide" onRequestClose={() => setFormVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.formOverlay}>
            <View style={[styles.formModal, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.formHeader}>
                <Text style={[styles.formTitle, { color: colors.textPrimary }]}>Add Email Account</Text>
                <TouchableOpacity testID="close-connector-form" onPress={() => setFormVisible(false)}>
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Provider Selection */}
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Provider</Text>
                <View style={styles.providerRow}>
                  {PROVIDERS.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      testID={`provider-${p.id}`}
                      onPress={() => setProvider(p.id)}
                      style={[
                        styles.providerChip,
                        { backgroundColor: provider === p.id ? colors.accent : colors.surfaceElevated, borderColor: colors.border },
                      ]}
                    >
                      <Text style={{ color: provider === p.id ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                  {PROVIDERS.find(p => p.id === provider)?.hint}
                </Text>

                <TextInput
                  testID="connector-email-input"
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.textSecondary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TextInput
                  testID="connector-password-input"
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                  placeholder="Password / App Password"
                  placeholderTextColor={colors.textSecondary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />

                {provider === 'custom' && (
                  <>
                    <TextInput
                      testID="connector-smtp-host"
                      style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                      placeholder="SMTP Host (e.g. smtp.example.com)"
                      placeholderTextColor={colors.textSecondary}
                      value={smtpHost}
                      onChangeText={setSmtpHost}
                    />
                    <TextInput
                      testID="connector-imap-host"
                      style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                      placeholder="IMAP Host (e.g. imap.example.com)"
                      placeholderTextColor={colors.textSecondary}
                      value={imapHost}
                      onChangeText={setImapHost}
                    />
                  </>
                )}

                <TouchableOpacity
                  testID="save-connector-btn"
                  onPress={handleAdd}
                  disabled={saving || !email.trim() || !password.trim()}
                  style={[styles.saveBtn, { backgroundColor: saving || !email.trim() || !password.trim() ? colors.border : colors.accent }]}
                >
                  {saving ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.saveBtnText}>Connect Account</Text>}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subtitle: { fontSize: 14, marginBottom: 16, lineHeight: 20 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, marginBottom: 16 },
  addBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  emptyBox: { borderWidth: 1, borderRadius: 14, padding: 32, alignItems: 'center', gap: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  connectorCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  connectorTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  connectorInfo: { flex: 1, gap: 4 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  connectorEmail: { fontSize: 15, fontWeight: '700' },
  connectorProvider: { fontSize: 12, fontFamily: 'monospace' },
  errorText: { fontSize: 11 },
  connectorActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  testBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  testBtnText: { fontSize: 11, fontWeight: '600' },
  // Form
  formOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  formModal: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderBottomWidth: 0, padding: 20, maxHeight: '80%' },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  formTitle: { fontSize: 18, fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  providerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  providerChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  hintText: { fontSize: 12, marginBottom: 14, fontStyle: 'italic' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, marginBottom: 12 },
  saveBtn: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 4, marginBottom: 20 },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
});
