import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, TextInput, Modal, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import { Sparkles, Plus, Trash2, Edit3, X, Clock } from 'lucide-react-native';
import { validateTitle, sanitizeInput, logError } from '../../src/utils/validation';

import { apiGet, apiPost, apiPut, apiDelete } from '../../src/utils/api';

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
  const [formVisible, setFormVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [formTime, setFormTime] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');

  const fetchEvents = useCallback(async () => {
    try {
      const data = await apiGet('/api/calendar/events');
      setEvents(data.events || []);
    } catch {
      // keep current events
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const openCreate = () => {
    setEditingEvent(null);
    setFormTime('');
    setFormTitle('');
    setFormSubtitle('');
    setFormVisible(true);
  };

  const openEdit = (evt: CalendarEvent) => {
    setEditingEvent(evt);
    setFormTime(evt.time);
    setFormTitle(evt.title);
    setFormSubtitle(evt.subtitle);
    setFormVisible(true);
  };

  const handleSave = async () => {
    const titleErr = validateTitle(formTitle);
    if (titleErr) { Alert.alert('Validation', titleErr); return; }
    if (!formTime.trim()) { Alert.alert('Validation', 'Time is required'); return; }
    const cleanTitle = sanitizeInput(formTitle);
    const cleanSubtitle = sanitizeInput(formSubtitle);
    try {
      if (editingEvent) {
        await apiPut(`/api/calendar/events/${editingEvent.id}`, { time: formTime, title: cleanTitle, subtitle: cleanSubtitle });
      } else {
        await apiPost('/api/calendar/events', { time: formTime, title: cleanTitle, subtitle: cleanSubtitle });
      }
      setFormVisible(false);
      fetchEvents();
    } catch (e) {
      logError('Calendar save', e);
      Alert.alert('Error', 'Failed to save event');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiDelete(`/api/calendar/events/${id}`);
      fetchEvents();
    } catch {
      Alert.alert('Error', 'Failed to delete');
    }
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
            <View style={styles.headerBtns}>
              <TouchableOpacity testID="add-event-btn" onPress={openCreate} style={[styles.addBtn, { backgroundColor: colors.accent }]}>
                <Plus size={16} color="#FFF" />
                <Text style={styles.addBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {events.length === 0 ? (
            <View style={styles.emptyState}>
              <Clock size={32} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No events yet. Tap + Add to create one.</Text>
            </View>
          ) : (
            events.map((evt) => {
              const borderColor = evt.accent_override || colors.accent;
              return (
                <View key={evt.id} style={styles.eventRow}>
                  <Text style={[styles.timeText, { color: colors.textSecondary }]}>{evt.time}</Text>
                  <View style={[styles.eventCard, { backgroundColor: colors.surfaceElevated, borderLeftColor: borderColor }]}>
                    <View style={styles.eventContent}>
                      <Text style={[styles.eventTitle, { color: colors.textPrimary }]}>{evt.title}</Text>
                      <Text style={[styles.eventSubtitle, { color: colors.textSecondary }]}>{evt.subtitle}</Text>
                    </View>
                    <View style={styles.eventActions}>
                      <TouchableOpacity testID={`edit-event-${evt.id}`} onPress={() => openEdit(evt)} style={styles.actionBtn}>
                        <Edit3 size={14} color={colors.accent} />
                      </TouchableOpacity>
                      <TouchableOpacity testID={`delete-event-${evt.id}`} onPress={() => handleDelete(evt.id)} style={styles.actionBtn}>
                        <Trash2 size={14} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Event Form Modal */}
      <Modal transparent visible={formVisible} animationType="slide" onRequestClose={() => setFormVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.formOverlay}>
            <View style={[styles.formModal, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.formHeader}>
                <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
                  {editingEvent ? 'Edit Event' : 'New Event'}
                </Text>
                <TouchableOpacity testID="close-form-btn" onPress={() => setFormVisible(false)}>
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TextInput
                testID="event-time-input"
                style={[styles.formInput, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="Time (e.g. 09:00 AM)"
                placeholderTextColor={colors.textSecondary}
                value={formTime}
                onChangeText={setFormTime}
              />
              <TextInput
                testID="event-title-input"
                style={[styles.formInput, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="Event Title"
                placeholderTextColor={colors.textSecondary}
                value={formTitle}
                onChangeText={setFormTitle}
              />
              <TextInput
                testID="event-subtitle-input"
                style={[styles.formInput, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="Description (optional)"
                placeholderTextColor={colors.textSecondary}
                value={formSubtitle}
                onChangeText={setFormSubtitle}
              />
              <TouchableOpacity
                testID="save-event-btn"
                onPress={handleSave}
                disabled={!formTime.trim() || !formTitle.trim()}
                style={[styles.saveBtn, { backgroundColor: !formTime.trim() || !formTitle.trim() ? colors.border : colors.accent }]}
              >
                <Text style={styles.saveBtnText}>{editingEvent ? 'Update' : 'Create'} Event</Text>
              </TouchableOpacity>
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
  calContainer: { borderWidth: 1, borderRadius: 14, padding: 16 },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  calTitle: { fontSize: 17, fontWeight: '700' },
  headerBtns: { flexDirection: 'row', gap: 8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 14, textAlign: 'center' },
  eventRow: { flexDirection: 'row', marginBottom: 12, gap: 12 },
  timeText: { width: 72, fontSize: 13, fontFamily: 'monospace', paddingTop: 10, textAlign: 'right' },
  eventCard: { flex: 1, borderLeftWidth: 3, borderRadius: 10, padding: 12, flexDirection: 'row', justifyContent: 'space-between' },
  eventContent: { flex: 1 },
  eventTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  eventSubtitle: { fontSize: 12 },
  eventActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionBtn: { padding: 6 },
  // Form Modal
  formOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  formModal: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderBottomWidth: 0, padding: 20 },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  formTitle: { fontSize: 18, fontWeight: '700' },
  formInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, marginBottom: 12 },
  saveBtn: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
});
