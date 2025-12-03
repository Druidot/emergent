import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Stack } from 'expo-router';
import { getDatabase } from '../../services/database';
import { summarizeEmail, draftEmail } from '../../services/ai';

interface Email {
  id: number;
  sender: string;
  subject: string;
  body: string;
  timestamp: string;
  read: number;
  summary?: string;
  priority: string;
}

export default function EmailScreen() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [draftTo, setDraftTo] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftContext, setDraftContext] = useState('');
  const [generatedDraft, setGeneratedDraft] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    loadEmails();
  }, []);

  const loadEmails = async () => {
    setLoading(true);
    try {
      const db = getDatabase();
      const result = await db.getAllAsync<Email>('SELECT * FROM emails ORDER BY timestamp DESC');
      setEmails(result);
    } catch (error) {
      console.error('Error loading emails:', error);
      Alert.alert('Error', 'Failed to load emails');
    } finally {
      setLoading(false);
    }
  };

  const summarizeEmailHandler = async (email: Email) => {
    if (email.summary) {
      return; // Already summarized
    }
    
    setSummarizing(true);
    try {
      const summary = await summarizeEmail(email.sender, email.subject, email.body);
      const db = getDatabase();
      await db.runAsync('UPDATE emails SET summary = ? WHERE id = ?', summary, email.id);
      
      setEmails(prev =>
        prev.map(e => (e.id === email.id ? { ...e, summary } : e))
      );
      
      if (selectedEmail?.id === email.id) {
        setSelectedEmail({ ...email, summary });
      }
    } catch (error) {
      console.error('Error summarizing email:', error);
      Alert.alert('Error', 'Failed to summarize email. Please check your internet connection.');
    } finally {
      setSummarizing(false);
    }
  };

  const markAsRead = async (emailId: number) => {
    try {
      const db = getDatabase();
      await db.runAsync('UPDATE emails SET read = 1 WHERE id = ?', emailId);
      setEmails(prev => prev.map(e => (e.id === emailId ? { ...e, read: 1 } : e)));
    } catch (error) {
      console.error('Error marking email as read:', error);
    }
  };

  const draftEmailHandler = async () => {
    if (!draftTo || !draftSubject || !draftContext) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const draft = await draftEmail(draftTo, draftSubject, draftContext);
      setGeneratedDraft(draft);
    } catch (error) {
      console.error('Error drafting email:', error);
      Alert.alert('Error', 'Failed to draft email. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const openEmail = (email: Email) => {
    setSelectedEmail(email);
    setShowModal(true);
    if (!email.read) {
      markAsRead(email.id);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#FF3B30';
      case 'medium': return '#FF9500';
      default: return '#34C759';
    }
  };

  const renderEmail = ({ item }: { item: Email }) => (
    <TouchableOpacity style={styles.emailItem} onPress={() => openEmail(item)}>
      <View style={styles.emailHeader}>
        <View style={[styles.priorityDot, { backgroundColor: getPriorityColor(item.priority) }]} />
        <Text style={[styles.sender, !item.read && styles.unread]}>{item.sender}</Text>
        {!item.read && <View style={styles.unreadBadge} />}
      </View>
      <Text style={[styles.subject, !item.read && styles.unread]} numberOfLines={1}>
        {item.subject}
      </Text>
      <Text style={styles.preview} numberOfLines={2}>
        {item.body}
      </Text>
      <Text style={styles.timestamp}>{format(new Date(item.timestamp), 'MMM dd, HH:mm')}</Text>
    </TouchableOpacity>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Emails', headerShown: true }} />
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Inbox</Text>
          <TouchableOpacity
            style={styles.draftButton}
            onPress={() => setShowDraftModal(true)}
          >
            <Ionicons name="create-outline" size={24} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {loading && !emails.length ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
          </View>
        ) : (
          <FlatList
            data={emails}
            renderItem={renderEmail}
            keyExtractor={item => item.id.toString()}
            onRefresh={loadEmails}
            refreshing={loading}
            contentContainerStyle={styles.listContent}
          />
        )}

        {/* Email Detail Modal */}
        <Modal visible={showModal} animationType="slide" onRequestClose={() => setShowModal(false)}>
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={28} color="#007AFF" />
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => selectedEmail && summarizeEmailHandler(selectedEmail)}
                disabled={summarizing || !!selectedEmail?.summary}
              >
                {summarizing ? (
                  <ActivityIndicator size="small" color="#007AFF" />
                ) : (
                  <Ionicons name="bulb-outline" size={24} color={selectedEmail?.summary ? "#CCC" : "#007AFF"} />
                )}
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.modalSender}>{selectedEmail?.sender}</Text>
              <Text style={styles.modalSubject}>{selectedEmail?.subject}</Text>
              <Text style={styles.modalTimestamp}>
                {selectedEmail?.timestamp && format(new Date(selectedEmail.timestamp), 'MMM dd, yyyy HH:mm')}
              </Text>
              {selectedEmail?.summary && (
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryTitle}>AI Summary</Text>
                  <Text style={styles.summaryText}>{selectedEmail.summary}</Text>
                </View>
              )}
              <Text style={styles.modalBody}>{selectedEmail?.body}</Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* Draft Email Modal */}
        <Modal visible={showDraftModal} animationType="slide" onRequestClose={() => setShowDraftModal(false)}>
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => {
                setShowDraftModal(false);
                setGeneratedDraft('');
                setDraftTo('');
                setDraftSubject('');
                setDraftContext('');
              }}>
                <Ionicons name="close" size={28} color="#007AFF" />
              </TouchableOpacity>
              <Text style={styles.modalHeaderTitle}>Draft Email</Text>
              <TouchableOpacity onPress={draftEmailHandler} disabled={loading}>
                {loading ? (
                  <ActivityIndicator size="small" color="#007AFF" />
                ) : (
                  <Ionicons name="sparkles" size={24} color="#007AFF" />
                )}
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.inputLabel}>To:</Text>
              <TextInput
                style={styles.textInput}
                value={draftTo}
                onChangeText={setDraftTo}
                placeholder="recipient@example.com"
              />
              <Text style={styles.inputLabel}>Subject:</Text>
              <TextInput
                style={styles.textInput}
                value={draftSubject}
                onChangeText={setDraftSubject}
                placeholder="Email subject"
              />
              <Text style={styles.inputLabel}>Context / Instructions:</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={draftContext}
                onChangeText={setDraftContext}
                placeholder="Tell me what you want to say..."
                multiline
                numberOfLines={4}
              />
              {generatedDraft ? (
                <View style={styles.draftBox}>
                  <Text style={styles.draftTitle}>Generated Draft:</Text>
                  <Text style={styles.draftText}>{generatedDraft}</Text>
                </View>
              ) : null}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  draftButton: {
    padding: 8,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 8,
  },
  emailItem: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    marginHorizontal: 8,
  },
  emailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  sender: {
    fontSize: 16,
    color: '#666',
    flex: 1,
  },
  unread: {
    fontWeight: 'bold',
    color: '#333',
  },
  unreadBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
  },
  subject: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  preview: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  modalSender: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  modalSubject: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modalTimestamp: {
    fontSize: 14,
    color: '#999',
    marginBottom: 16,
  },
  summaryBox: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  modalBody: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  draftBox: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  draftTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8,
  },
  draftText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
});
