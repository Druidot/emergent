import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { getDB, getCurrentLanguage } from '../services/Database';
import * as Speech from 'expo-speech';
import * as Notifications from 'expo-notifications';
import { format, addDays, startOfWeek } from 'date-fns';

interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  start_time: number;
  end_time: number;
  language: string;
  reminder_enabled: number;
  location?: string;
}

export default function CalendarScreen() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    location: '',
    date: new Date(),
  });
  const [currentLanguage, setCurrentLanguage] = useState('en-US');

  useEffect(() => {
    loadEvents();
    loadLanguage();
    setupNotifications();
  }, []);

  const setupNotifications = async () => {
    try {
      await Notifications.requestPermissionsAsync();
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
    } catch (error) {
      // Notification setup failed silently
    }
  };

  const loadLanguage = async () => {
    const lang = await getCurrentLanguage();
    setCurrentLanguage(lang);
  };

  const loadEvents = async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<CalendarEvent>(
        'SELECT * FROM events WHERE start_time >= ? ORDER BY start_time',
        Date.now()
      );
      setEvents(result);
    } catch (error) {
      console.error('Load events error:', error);
    }
  };

  const saveEvent = async () => {
    if (!newEvent.title.trim()) {
      Alert.alert('Error', 'Please enter event title');
      return;
    }

    try {
      const db = getDB();
      const startTime = newEvent.date.getTime();
      const endTime = startTime + 3600000; // 1 hour

      await db.runAsync(
        'INSERT INTO events (title, description, start_time, end_time, language, location, created_at, reminder_enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        newEvent.title,
        newEvent.description,
        startTime,
        endTime,
        currentLanguage,
        newEvent.location,
        Date.now(),
        1
      );

      // Schedule voice reminder
      await scheduleVoiceReminder(newEvent.title, startTime);

      setShowModal(false);
      setNewEvent({ title: '', description: '', location: '', date: new Date() });
      loadEvents();
    } catch (error) {
      console.error('Save event error:', error);
      Alert.alert('Error', 'Failed to save event');
    }
  };

  const scheduleVoiceReminder = async (title: string, eventTime: number) => {
    try {
      const reminderTime = eventTime - 900000; // 15 minutes before
      if (reminderTime > Date.now()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Event Reminder',
            body: title,
            sound: true,
          },
          trigger: { date: new Date(reminderTime) },
        });
      }
    } catch (error) {
      console.error('Schedule reminder error:', error);
    }
  };

  const deleteEvent = async (id: number) => {
    Alert.alert('Delete Event', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const db = getDB();
            await db.runAsync('DELETE FROM events WHERE id = ?', id);
            loadEvents();
          } catch (error) {
            console.error('Delete error:', error);
          }
        },
      },
    ]);
  };

  const speakEvent = async (event: CalendarEvent) => {
    const text = `${event.title}. ${event.description || ''}. ${new Date(event.start_time).toLocaleString()}`;
    await Speech.speak(text, {
      language: event.language,
      pitch: 1.0,
      rate: 0.9,
    });
  };

  const getTodayEvents = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return events.filter(event => {
      const eventDate = format(new Date(event.start_time), 'yyyy-MM-dd');
      return eventDate === today;
    });
  };

  const renderEvent = ({ item }: { item: CalendarEvent }) => (
    <View style={styles.eventCard}>
      <View style={styles.eventHeader}>
        <View style={styles.eventTime}>
          <Ionicons name="time" size={16} color="#007AFF" />
          <Text style={styles.eventTimeText}>
            {format(new Date(item.start_time), 'HH:mm')}
          </Text>
        </View>
        <View style={styles.eventActions}>
          <TouchableOpacity onPress={() => speakEvent(item)} style={styles.actionBtn}>
            <Ionicons name="volume-high" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteEvent(item.id)} style={styles.actionBtn}>
            <Ionicons name="trash" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.eventTitle}>{item.title}</Text>
      {item.description && (
        <Text style={styles.eventDesc}>{item.description}</Text>
      )}
      {item.location && (
        <View style={styles.eventDetail}>
          <Ionicons name="location" size={14} color="#666" />
          <Text style={styles.eventDetailText}>{item.location}</Text>
        </View>
      )}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Calendar', headerShown: true }} />
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Today's Events</Text>
          <TouchableOpacity onPress={() => setShowModal(true)}>
            <Ionicons name="add-circle" size={32} color="#007AFF" />
          </TouchableOpacity>
        </View>

        <FlatList
          data={getTodayEvents()}
          renderItem={renderEvent}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No events today</Text>
            </View>
          }
        />

        <Modal visible={showModal} animationType="slide" onRequestClose={() => setShowModal(false)}>
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={28} color="#007AFF" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>New Event</Text>
              <TouchableOpacity onPress={saveEvent}>
                <Ionicons name="checkmark" size={28} color="#007AFF" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                value={newEvent.title}
                onChangeText={text => setNewEvent({ ...newEvent, title: text })}
                placeholder="Event title"
              />
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={newEvent.description}
                onChangeText={text => setNewEvent({ ...newEvent, description: text })}
                placeholder="Event description"
                multiline
                numberOfLines={3}
              />
              <Text style={styles.label}>Location</Text>
              <TextInput
                style={styles.input}
                value={newEvent.location}
                onChangeText={text => setNewEvent({ ...newEvent, location: text })}
                placeholder="Event location"
              />
              <Text style={styles.noteText}>✅ Voice reminder will be set 15 minutes before</Text>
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
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  list: {
    padding: 16,
  },
  eventCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  eventTime: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventTimeText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
    fontWeight: '600',
  },
  eventActions: {
    flexDirection: 'row',
  },
  actionBtn: {
    marginLeft: 12,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  eventDesc: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  eventDetail: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventDetailText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  empty: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
  modal: {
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
  label: {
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
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  noteText: {
    fontSize: 14,
    color: '#34C759',
    marginTop: 16,
  },
});
