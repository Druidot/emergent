import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Modal, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import {
  Plus, Trash2, X, Mail, CheckCircle, XCircle, Send,
  Inbox, PenSquare, ArrowLeft, RefreshCw, User, Clock,
} from 'lucide-react-native';
import { apiGet, apiPost, apiDelete } from '../../src/utils/api';
import { validateEmail, logError } from '../../src/utils/validation';

interface Connector {
  id: string; email: string; provider: string; display_name: string;
  smtp_host: string; imap_host: string; connected: boolean; last_error: string;
}

interface EmailMessage {
  id: string; from: string; subject: string; date: string; body_preview: string;
}

const PROVIDERS = [
  { id: 'gmail', label: 'Gmail', hint: 'Use App Password (not regular password)' },
  { id: 'outlook', label: 'Outlook / Hotmail', hint: 'Use your regular password' },
  { id: 'yahoo', label: 'Yahoo Mail', hint: 'Use App Password' },
  { id: 'custom', label: 'Custom SMTP/IMAP', hint: 'Enter server details manually' },
];

type ScreenMode = 'list' | 'inbox' | 'compose' | 'read';

export default function ConnectorsScreen() {
  const { colors } = useTheme();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [provider, setProvider] = useState('gmail');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [smtpHost, setSmtpHost] = useState('');
  const [imapHost, setImapHost] = useState('');
  const [saving, setSaving] = useState(false);

  // Inbox state
  const [mode, setMode] = useState<ScreenMode>('list');
  const [activeConnector, setActiveConnector] = useState<Connector | null>(null);
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxError, setInboxError] = useState('');
  const [selectedMsg, setSelectedMsg] = useState<EmailMessage | null>(null);

  // Compose state
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [sending, setSending] = useState(false);

  const fetchConnectors = useCallback(async () => {
    try {
      const data = await apiGet('/api/connectors');
      setConnectors(data.connectors || []);
    } catch { /* */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchConnectors(); }, [fetchConnectors]);

  const handleAdd = async () => {
    const emailErr = validateEmail(email);
    if (emailErr) { Alert.alert('Validation', emailErr); return; }
    if (!password.trim()) { Alert.alert('Validation', 'Password is required'); return; }
    setSaving(true);
    try {
      const body: any = { email, password, provider };
      if (provider === 'custom') {
        body.smtp_host = smtpHost;
        body.smtp_port = 587;
        body.imap_host = imapHost;
        body.imap_port = 993;
      }
      const data = await apiPost('/api/connectors', body);
      if (data.connected) {
        Alert.alert('Success', `Connected to ${email}`);
      } else {
        Alert.alert('Connection Issue', data.last_error || 'Could not connect. Check credentials.');
      }
      setFormVisible(false);
      setEmail(''); setPassword('');
      fetchConnectors();
    } catch (e) { logError('Add connector', e); Alert.alert('Error', 'Failed to save connector'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/connectors/${id}`);
    fetchConnectors();
  };

  const handleTest = async (id: string) => {
    const data = await apiPost(`/api/connectors/${id}/test`, {});
    Alert.alert(data.status === 'connected' ? 'Success' : 'Failed', data.message);
    fetchConnectors();
  };

  const openInbox = async (c: Connector) => {
    setActiveConnector(c);
    setMode('inbox');
    setInboxLoading(true);
    setInboxError('');
    try {
      const data = await apiGet(`/api/email/inbox/${c.id}?limit=15`);
      if (data.error) { setInboxError(data.error); setMessages([]); }
      else { setMessages(data.messages || []); }
    } catch { setInboxError('Failed to load inbox'); }
    finally { setInboxLoading(false); }
  };

  const refreshInbox = () => { if (activeConnector) openInbox(activeConnector); };

  const openCompose = (c: Connector) => {
    setActiveConnector(c);
    setComposeTo(''); setComposeSubject(''); setComposeBody('');
    setMode('compose');
  };

  const handleSend = async () => {
    if (!activeConnector || !composeTo.trim() || !composeSubject.trim()) return;
    setSending(true);
    try {
      const data = await apiPost('/api/email/send', {
        connector_id: activeConnector.id,
        to: composeTo, subject: composeSubject, body: composeBody,
      });
      if (data.status === 'sent') {
        Alert.alert('Sent', data.message);
        setMode('list');
      } else {
        Alert.alert('Failed', data.error || 'Could not send email');
      }
    } catch { Alert.alert('Error', 'Send failed'); }
    finally { setSending(false); }
  };

  const goBack = () => { setMode('list'); setSelectedMsg(null); };

  // ==================
  // INBOX VIEW
  // ==================
  if (mode === 'inbox') {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Inbox" />
        <View style={[styles.subHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity testID="inbox-back-btn" onPress={goBack} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.subHeaderTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {activeConnector?.email}
          </Text>
          <TouchableOpacity testID="inbox-refresh-btn" onPress={refreshInbox}>
            <RefreshCw size={18} color={colors.accent} />
          </TouchableOpacity>
        </View>

        {inboxLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading inbox...</Text>
          </View>
        ) : inboxError ? (
          <View style={styles.errorContainer}>
            <XCircle size={32} color={colors.danger} />
            <Text style={[styles.errorMsg, { color: colors.danger }]}>{inboxError}</Text>
            <Text style={[styles.errorHint, { color: colors.textSecondary }]}>
              Make sure your email credentials are correct and IMAP is enabled.
            </Text>
          </View>
        ) : selectedMsg ? (
          // Read single email
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity testID="email-back-btn" onPress={() => setSelectedMsg(null)} style={styles.emailBackRow}>
              <ArrowLeft size={16} color={colors.accent} />
              <Text style={[styles.emailBackText, { color: colors.accent }]}>Back to inbox</Text>
            </TouchableOpacity>
            <View style={[styles.emailDetail, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.emailDetailSubject, { color: colors.textPrimary }]}>{selectedMsg.subject}</Text>
              <View style={styles.emailMetaRow}>
                <User size={14} color={colors.textSecondary} />
                <Text style={[styles.emailMetaText, { color: colors.textSecondary }]}>{selectedMsg.from}</Text>
              </View>
              <View style={styles.emailMetaRow}>
                <Clock size={14} color={colors.textSecondary} />
                <Text style={[styles.emailMetaText, { color: colors.textSecondary }]}>{selectedMsg.date}</Text>
              </View>
              <View style={[styles.emailBody, { borderTopColor: colors.border }]}>
                <Text style={[styles.emailBodyText, { color: colors.textPrimary }]}>{selectedMsg.body_preview}</Text>
              </View>
            </View>
          </ScrollView>
        ) : (
          // Email list
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            {messages.length === 0 ? (
              <View style={styles.emptyInbox}>
                <Inbox size={32} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Inbox is empty</Text>
              </View>
            ) : (
              messages.map((msg) => (
                <TouchableOpacity
                  key={msg.id}
                  testID={`email-msg-${msg.id}`}
                  onPress={() => setSelectedMsg(msg)}
                  activeOpacity={0.7}
                  style={[styles.msgCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.msgTop}>
                    <Text style={[styles.msgFrom, { color: colors.textPrimary }]} numberOfLines={1}>{msg.from}</Text>
                    <Text style={[styles.msgDate, { color: colors.textSecondary }]} numberOfLines={1}>{msg.date?.split(',')[0]}</Text>
                  </View>
                  <Text style={[styles.msgSubject, { color: colors.textPrimary }]} numberOfLines={1}>{msg.subject}</Text>
                  <Text style={[styles.msgPreview, { color: colors.textSecondary }]} numberOfLines={2}>{msg.body_preview}</Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    );
  }

  // ==================
  // COMPOSE VIEW
  // ==================
  if (mode === 'compose') {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Compose" />
        <View style={[styles.subHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity testID="compose-back-btn" onPress={goBack} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.subHeaderTitle, { color: colors.textSecondary }]}>
            From: {activeConnector?.email}
          </Text>
          <View style={{ width: 20 }} />
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <TextInput
              testID="compose-to-input"
              style={[styles.composeInput, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="To (email address)"
              placeholderTextColor={colors.textSecondary}
              value={composeTo}
              onChangeText={setComposeTo}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              testID="compose-subject-input"
              style={[styles.composeInput, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="Subject"
              placeholderTextColor={colors.textSecondary}
              value={composeSubject}
              onChangeText={setComposeSubject}
            />
            <TextInput
              testID="compose-body-input"
              style={[styles.composeBody, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="Write your email..."
              placeholderTextColor={colors.textSecondary}
              value={composeBody}
              onChangeText={setComposeBody}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
            />
            <TouchableOpacity
              testID="send-email-btn"
              onPress={handleSend}
              disabled={sending || !composeTo.trim() || !composeSubject.trim()}
              style={[styles.sendBtn, { backgroundColor: sending || !composeTo.trim() || !composeSubject.trim() ? colors.border : colors.accent }]}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Send size={18} color="#FFF" />
                  <Text style={styles.sendBtnText}>Send Email</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ==================
  // CONNECTOR LIST VIEW
  // ==================
  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Email" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Email" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Add email accounts via SMTP/IMAP to send and receive emails.
        </Text>

        <TouchableOpacity testID="add-connector-btn" onPress={() => setFormVisible(true)} style={[styles.addBtn, { backgroundColor: colors.accent }]}>
          <Plus size={18} color="#FFF" />
          <Text style={styles.addBtnText}>Add Email Account</Text>
        </TouchableOpacity>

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
                    {c.connected ? <CheckCircle size={16} color={colors.success} /> : <XCircle size={16} color={colors.danger} />}
                    <Text style={[styles.connectorEmail, { color: colors.textPrimary }]}>{c.email}</Text>
                  </View>
                  <Text style={[styles.connectorProvider, { color: colors.textSecondary }]}>
                    {c.provider.toUpperCase()} • {c.connected ? 'Connected' : 'Disconnected'}
                  </Text>
                  {c.last_error ? <Text style={[styles.errorText, { color: colors.danger }]} numberOfLines={1}>{c.last_error}</Text> : null}
                </View>
                <TouchableOpacity testID={`delete-connector-${c.id}`} onPress={() => handleDelete(c.id)}>
                  <Trash2 size={16} color={colors.danger} />
                </TouchableOpacity>
              </View>

              {/* Action buttons row */}
              <View style={styles.actionRow}>
                <TouchableOpacity testID={`inbox-btn-${c.id}`} onPress={() => openInbox(c)} style={[styles.actionBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                  <Inbox size={16} color={colors.accent} />
                  <Text style={[styles.actionBtnText, { color: colors.accent }]}>Inbox</Text>
                </TouchableOpacity>
                <TouchableOpacity testID={`compose-btn-${c.id}`} onPress={() => openCompose(c)} style={[styles.actionBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                  <PenSquare size={16} color={colors.accent} />
                  <Text style={[styles.actionBtnText, { color: colors.accent }]}>Compose</Text>
                </TouchableOpacity>
                <TouchableOpacity testID={`test-connector-${c.id}`} onPress={() => handleTest(c.id)} style={[styles.actionBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                  <Send size={16} color={colors.textSecondary} />
                  <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>Test</Text>
                </TouchableOpacity>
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
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Provider</Text>
                <View style={styles.providerRow}>
                  {PROVIDERS.map((p) => (
                    <TouchableOpacity key={p.id} testID={`provider-${p.id}`} onPress={() => setProvider(p.id)}
                      style={[styles.providerChip, { backgroundColor: provider === p.id ? colors.accent : colors.surfaceElevated, borderColor: colors.border }]}>
                      <Text style={{ color: provider === p.id ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>{p.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[styles.hintText, { color: colors.textSecondary }]}>{PROVIDERS.find(p => p.id === provider)?.hint}</Text>
                <TextInput testID="connector-email-input" style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                  placeholder="Email address" placeholderTextColor={colors.textSecondary} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <TextInput testID="connector-password-input" style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                  placeholder="Password / App Password" placeholderTextColor={colors.textSecondary} value={password} onChangeText={setPassword} secureTextEntry />
                {provider === 'custom' && (
                  <>
                    <TextInput testID="connector-smtp-host" style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                      placeholder="SMTP Host" placeholderTextColor={colors.textSecondary} value={smtpHost} onChangeText={setSmtpHost} />
                    <TextInput testID="connector-imap-host" style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                      placeholder="IMAP Host" placeholderTextColor={colors.textSecondary} value={imapHost} onChangeText={setImapHost} />
                  </>
                )}
                <TouchableOpacity testID="save-connector-btn" onPress={handleAdd} disabled={saving || !email.trim() || !password.trim()}
                  style={[styles.saveBtn, { backgroundColor: saving || !email.trim() || !password.trim() ? colors.border : colors.accent }]}>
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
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
  // Action buttons for each connector
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  actionBtnText: { fontSize: 12, fontWeight: '600' },
  // Sub header
  subHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  subHeaderTitle: { fontSize: 14, fontWeight: '600', flex: 1, marginHorizontal: 12 },
  // Inbox
  emptyInbox: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  msgCard: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 8 },
  msgTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  msgFrom: { fontSize: 13, fontWeight: '700', flex: 1 },
  msgDate: { fontSize: 11, fontFamily: 'monospace' },
  msgSubject: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  msgPreview: { fontSize: 13, lineHeight: 18 },
  // Read email
  emailBackRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  emailBackText: { fontSize: 14, fontWeight: '600' },
  emailDetail: { borderWidth: 1, borderRadius: 14, padding: 16 },
  emailDetailSubject: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  emailMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  emailMetaText: { fontSize: 13 },
  emailBody: { borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
  emailBodyText: { fontSize: 15, lineHeight: 24 },
  // Error
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  errorMsg: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  errorHint: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  // Compose
  composeInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, marginBottom: 12 },
  composeBody: { borderWidth: 1, borderRadius: 10, padding: 14, fontSize: 15, minHeight: 200, marginBottom: 16 },
  sendBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  sendBtnText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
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
