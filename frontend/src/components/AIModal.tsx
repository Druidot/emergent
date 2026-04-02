import React, { useState } from 'react';
import {
  View, Text, Modal, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { X, Send, Bot, Copy } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

type AIMode = 'translate' | 'research' | 'email' | 'summarize' | 'rag' | 'demo';

interface Props {
  visible: boolean;
  featureId: string;
  featureTitle: string;
  onClose: () => void;
}

const MODE_MAP: Record<string, AIMode> = {
  translation: 'translate',
  research: 'research',
  email: 'email',
  doc: 'summarize',
  rag: 'rag',
};

const PLACEHOLDERS: Record<AIMode, string> = {
  translate: 'Enter text to translate...',
  research: 'Enter your research query...',
  email: 'Enter email subject/topic...',
  summarize: 'Paste text to summarize...',
  rag: 'Search your uploaded documents...',
  demo: 'This feature is coming soon...',
};

const LANGUAGE_OPTIONS = ['French', 'Spanish', 'German', 'Japanese', 'Chinese', 'Arabic', 'Portuguese', 'Hindi', 'Korean', 'Russian'];

export default function AIModal({ visible, featureId, featureTitle, onClose }: Props) {
  const { colors } = useTheme();
  const mode = MODE_MAP[featureId] || 'demo';
  const [input, setInput] = useState('');
  const [targetLang, setTargetLang] = useState('French');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    if (!input.trim() || mode === 'demo') return;
    setLoading(true);
    setResult('');
    try {
      let endpoint = '';
      let body: any = {};
      switch (mode) {
        case 'translate':
          endpoint = '/api/ai/translate';
          body = { text: input, target_language: targetLang };
          break;
        case 'research':
          endpoint = '/api/ai/research';
          body = { query: input };
          break;
        case 'email':
          endpoint = '/api/ai/email-draft';
          body = { subject: input };
          break;
        case 'summarize':
          endpoint = '/api/ai/summarize';
          body = { text: input };
          break;
        case 'rag':
          endpoint = '/api/ai/rag-search';
          body = { query: input };
          break;
      }
      const resp = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      setResult(data.result || 'No response');
    } catch (e) {
      setResult('Error: Could not reach AI service. Make sure Ollama is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (result) {
      await Clipboard.setStringAsync(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    setInput('');
    setResult('');
    setLoading(false);
    onClose();
  };

  const isAIFeature = mode !== 'demo';

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.overlay]}>
          <View style={[styles.modal, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Bot size={20} color={colors.accent} />
                <Text style={[styles.title, { color: colors.textPrimary }]}>{featureTitle}</Text>
              </View>
              <TouchableOpacity testID="ai-modal-close" onPress={handleClose} style={styles.closeBtn}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {isAIFeature ? (
              <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
                {mode === 'translate' && (
                  <View style={styles.langRow}>
                    <Text style={[styles.langLabel, { color: colors.textSecondary }]}>Target:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.langScroll}>
                      {LANGUAGE_OPTIONS.map((lang) => (
                        <TouchableOpacity
                          key={lang}
                          testID={`lang-${lang.toLowerCase()}`}
                          onPress={() => setTargetLang(lang)}
                          style={[
                            styles.langChip,
                            { backgroundColor: targetLang === lang ? colors.accent : colors.surfaceElevated, borderColor: colors.border },
                          ]}
                        >
                          <Text style={{ color: targetLang === lang ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                            {lang}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                <TextInput
                  testID="ai-input"
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                  placeholder={PLACEHOLDERS[mode]}
                  placeholderTextColor={colors.textSecondary}
                  value={input}
                  onChangeText={setInput}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />

                <TouchableOpacity
                  testID="ai-submit-btn"
                  onPress={handleSubmit}
                  disabled={loading || !input.trim()}
                  style={[styles.submitBtn, { backgroundColor: loading || !input.trim() ? colors.border : colors.accent }]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <>
                      <Send size={16} color="#FFF" />
                      <Text style={styles.submitText}>Send to AI</Text>
                    </>
                  )}
                </TouchableOpacity>

                {loading && (
                  <View style={styles.loadingBox}>
                    <Text style={[styles.loadingText, { color: colors.accent }]}>Qwen 2.5 is thinking...</Text>
                  </View>
                )}

                {result ? (
                  <View style={[styles.resultBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                    <View style={styles.resultHeader}>
                      <Text style={[styles.resultLabel, { color: colors.accent }]}>AI Response</Text>
                      <TouchableOpacity testID="copy-result-btn" onPress={handleCopy}>
                        <Copy size={16} color={copied ? colors.success : colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.resultText, { color: colors.textPrimary }]}>{result}</Text>
                    <Text style={[styles.modelTag, { color: colors.textSecondary }]}>Model: qwen2.5:1.5b (local)</Text>
                  </View>
                ) : null}
              </ScrollView>
            ) : (
              <View style={styles.demoBody}>
                <Text style={[styles.demoText, { color: colors.textSecondary }]}>
                  This feature requires additional integrations (telephony, audio processing, etc.) and will be available in a future update.
                </Text>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderBottomWidth: 0, maxHeight: '85%', minHeight: 300 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 4 },
  body: { padding: 16, flex: 1 },
  langRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  langLabel: { fontSize: 13, fontWeight: '600' },
  langScroll: { flex: 1 },
  langChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, marginRight: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 15, minHeight: 100, marginBottom: 12 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12, marginBottom: 12 },
  submitText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  loadingBox: { alignItems: 'center', paddingVertical: 12 },
  loadingText: { fontSize: 14, fontWeight: '600', fontFamily: 'monospace' },
  resultBox: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 16 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  resultLabel: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  resultText: { fontSize: 15, lineHeight: 22 },
  modelTag: { fontSize: 11, marginTop: 8, fontFamily: 'monospace' },
  demoBody: { padding: 24, alignItems: 'center' },
  demoText: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
