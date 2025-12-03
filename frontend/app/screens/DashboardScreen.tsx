import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface DashboardStats {
  total_emails: number;
  unread_emails: number;
  today_meetings: number;
  pending_tasks: number;
  completed_tasks: number;
}

export default function DashboardScreen() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [meetingNotes, setMeetingNotes] = useState({
    title: '',
    attendees: '',
    notes: '',
  });
  const [document, setDocument] = useState({
    title: '',
    content: '',
  });
  const [generatedContent, setGeneratedContent] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
      Alert.alert('Error', 'Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const generateMeetingMinutes = async () => {
    if (!meetingNotes.title || !meetingNotes.notes) {
      Alert.alert('Error', 'Please fill in meeting title and notes');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/meetings/minutes`, {
        title: meetingNotes.title,
        date: new Date().toISOString(),
        attendees: meetingNotes.attendees.split(',').map(a => a.trim()).filter(a => a),
        notes: meetingNotes.notes,
      });
      setGeneratedContent(response.data.minutes);
    } catch (error) {
      console.error('Error generating minutes:', error);
      Alert.alert('Error', 'Failed to generate meeting minutes');
    } finally {
      setLoading(false);
    }
  };

  const summarizeDocument = async () => {
    if (!document.title || !document.content) {
      Alert.alert('Error', 'Please fill in document title and content');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/documents/summarize`, {
        title: document.title,
        content: document.content,
      });
      setGeneratedContent(response.data.summary);
    } catch (error) {
      console.error('Error summarizing document:', error);
      Alert.alert('Error', 'Failed to summarize document');
    } finally {
      setLoading(false);
    }
  };

  const renderStatCard = (icon: string, label: string, value: number, color: string) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statIconContainer}>
        <Ionicons name={icon as any} size={32} color={color} />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );

  const renderFeatureCard = (
    icon: string,
    title: string,
    description: string,
    color: string,
    onPress: () => void
  ) => (
    <TouchableOpacity style={styles.featureCard} onPress={onPress}>
      <View style={[styles.featureIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={28} color={color} />
      </View>
      <Text style={styles.featureTitle}>{title}</Text>
      <Text style={styles.featureDescription}>{description}</Text>
    </TouchableOpacity>
  );

  if (loading && !stats) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Good day, CEO</Text>
          <Text style={styles.subGreeting}>Your AI Secretary is ready to assist</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Overview</Text>
          <View style={styles.statsGrid}>
            {renderStatCard('mail-outline', 'Unread Emails', stats?.unread_emails || 0, '#FF3B30')}
            {renderStatCard('calendar-outline', "Today's Meetings", stats?.today_meetings || 0, '#007AFF')}
            {renderStatCard('checkbox-outline', 'Pending Tasks', stats?.pending_tasks || 0, '#FF9500')}
            {renderStatCard('checkmark-circle-outline', 'Completed', stats?.completed_tasks || 0, '#34C759')}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI Tools</Text>
          <View style={styles.featuresGrid}>
            {renderFeatureCard(
              'document-text-outline',
              'Meeting Minutes',
              'Generate AI-powered meeting minutes',
              '#007AFF',
              () => setShowMeetingModal(true)
            )}
            {renderFeatureCard(
              'document-outline',
              'Summarize Document',
              'Get AI summary of long documents',
              '#34C759',
              () => setShowDocModal(true)
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity style={styles.quickAction}>
            <Ionicons name="refresh-outline" size={24} color="#007AFF" />
            <Text style={styles.quickActionText} onPress={loadStats}>Refresh Dashboard</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Meeting Minutes Modal */}
      <Modal visible={showMeetingModal} animationType="slide" onRequestClose={() => setShowMeetingModal(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => {
              setShowMeetingModal(false);
              setGeneratedContent('');
            }}>
              <Ionicons name="close" size={28} color="#007AFF" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Meeting Minutes</Text>
            <TouchableOpacity onPress={generateMeetingMinutes}>
              <Ionicons name="sparkles" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            <Text style={styles.inputLabel}>Meeting Title *</Text>
            <TextInput
              style={styles.input}
              value={meetingNotes.title}
              onChangeText={text => setMeetingNotes({ ...meetingNotes, title: text })}
              placeholder="Q1 Strategy Meeting"
            />
            <Text style={styles.inputLabel}>Attendees (comma-separated)</Text>
            <TextInput
              style={styles.input}
              value={meetingNotes.attendees}
              onChangeText={text => setMeetingNotes({ ...meetingNotes, attendees: text })}
              placeholder="John, Jane, Mike"
            />
            <Text style={styles.inputLabel}>Meeting Notes *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={meetingNotes.notes}
              onChangeText={text => setMeetingNotes({ ...meetingNotes, notes: text })}
              placeholder="Enter your meeting notes here..."
              multiline
              numberOfLines={6}
            />
            {generatedContent ? (
              <View style={styles.resultBox}>
                <Text style={styles.resultTitle}>Generated Minutes:</Text>
                <Text style={styles.resultText}>{generatedContent}</Text>
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Document Summary Modal */}
      <Modal visible={showDocModal} animationType="slide" onRequestClose={() => setShowDocModal(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => {
              setShowDocModal(false);
              setGeneratedContent('');
            }}>
              <Ionicons name="close" size={28} color="#007AFF" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Document Summary</Text>
            <TouchableOpacity onPress={summarizeDocument}>
              <Ionicons name="sparkles" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            <Text style={styles.inputLabel}>Document Title *</Text>
            <TextInput
              style={styles.input}
              value={document.title}
              onChangeText={text => setDocument({ ...document, title: text })}
              placeholder="Financial Report Q1"
            />
            <Text style={styles.inputLabel}>Document Content *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={document.content}
              onChangeText={text => setDocument({ ...document, content: text })}
              placeholder="Paste your document content here..."
              multiline
              numberOfLines={8}
            />
            {generatedContent ? (
              <View style={styles.resultBox}>
                <Text style={styles.resultTitle}>Summary:</Text>
                <Text style={styles.resultText}>{generatedContent}</Text>
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 16,
    color: '#666',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  statsGrid: {
    gap: 12,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    marginBottom: 12,
  },
  statIconContainer: {
    marginRight: 16,
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  featuresGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  featureCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  featureIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  quickAction: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickActionText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
    fontWeight: '600',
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
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 150,
    textAlignVertical: 'top',
  },
  resultBox: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8,
  },
  resultText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
});
