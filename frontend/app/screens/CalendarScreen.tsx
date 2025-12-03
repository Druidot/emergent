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
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, addDays, startOfWeek } from 'date-fns';
import { Stack } from 'expo-router';
import { getDatabase } from '../../services/database';

interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  location?: string;
  attendees: string;
  created_at: string;
}

export default function CalendarScreen() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    location: '',
    attendees: '',
  });

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const db = getDatabase();
      const result = await db.getAllAsync<CalendarEvent>('SELECT * FROM calendar_events ORDER BY start_time ASC');
      setEvents(result);
    } catch (error) {
      console.error('Error loading events:', error);
      Alert.alert('Error', 'Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const createEvent = async () => {
    if (!newEvent.title) {
      Alert.alert('Error', 'Please enter event title');
      return;
    }

    const startTime = new Date(selectedDate);
    startTime.setHours(9, 0, 0, 0);
    const endTime = new Date(selectedDate);
    endTime.setHours(10, 0, 0, 0);

    try {
      const db = getDatabase();
      const result = await db.runAsync(
        'INSERT INTO calendar_events (title, description, start_time, end_time, location, attendees, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        newEvent.title,
        newEvent.description,
        startTime.toISOString(),
        endTime.toISOString(),
        newEvent.location,
        JSON.stringify(newEvent.attendees.split(',').map(a => a.trim()).filter(a => a)),
        new Date().toISOString()
      );

      const newEventData: CalendarEvent = {
        id: result.lastInsertRowId,
        title: newEvent.title,
        description: newEvent.description,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        location: newEvent.location,
        attendees: JSON.stringify(newEvent.attendees.split(',').map(a => a.trim()).filter(a => a)),
        created_at: new Date().toISOString(),
      };

      setEvents([...events, newEventData]);
      setShowModal(false);
      setNewEvent({ title: '', description: '', location: '', attendees: '' });
      Alert.alert('Success', 'Event created successfully');
    } catch (error) {
      console.error('Error creating event:', error);
      Alert.alert('Error', 'Failed to create event');
    }
  };

  const deleteEvent = async (eventId: number) => {
    Alert.alert(
      'Delete Event',
      'Are you sure you want to delete this event?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const db = getDatabase();
              await db.runAsync('DELETE FROM calendar_events WHERE id = ?', eventId);
              setEvents(events.filter(e => e.id !== eventId));
            } catch (error) {
              console.error('Error deleting event:', error);
              Alert.alert('Error', 'Failed to delete event');
            }
          },
        },
      ]
    );
  };

  const getWeekDays = () => {
    const start = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  };

  const getTodayEvents = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return events.filter(event => {
      const eventDate = format(new Date(event.start_time), 'yyyy-MM-dd');
      return eventDate === today;
    });
  };

  const parseAttendees = (attendeesStr: string): string[] => {
    try {
      return JSON.parse(attendeesStr);
    } catch {
      return [];
    }
  };

  const renderEvent = ({ item }: { item: CalendarEvent }) => (
    <View style={styles.eventCard}>
      <View style={styles.eventHeader}>
        <View style={styles.eventTime}>
          <Ionicons name="time-outline" size={16} color="#007AFF" />
          <Text style={styles.eventTimeText}>
            {format(new Date(item.start_time), 'HH:mm')} - {format(new Date(item.end_time), 'HH:mm')}
          </Text>
        </View>
        <TouchableOpacity onPress={() => deleteEvent(item.id)}>
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
        </TouchableOpacity>
      </View>
      <Text style={styles.eventTitle}>{item.title}</Text>
      {item.description && <Text style={styles.eventDescription}>{item.description}</Text>}
      {item.location && (
        <View style={styles.eventDetail}>
          <Ionicons name="location-outline" size={16} color="#666" />
          <Text style={styles.eventDetailText}>{item.location}</Text>
        </View>
      )}
      {parseAttendees(item.attendees).length > 0 && (
        <View style={styles.eventDetail}>
          <Ionicons name="people-outline" size={16} color="#666" />
          <Text style={styles.eventDetailText}>{parseAttendees(item.attendees).length} attendees</Text>
        </View>
      )}
    </View>
  );

  const renderWeekDay = (date: Date) => {
    const isToday = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
    return (
      <TouchableOpacity
        key={date.toISOString()}
        style={[styles.dayCell, isToday && styles.todayCell]}
        onPress={() => setSelectedDate(date)}
      >
        <Text style={[styles.dayName, isToday && styles.todayText]}>{format(date, 'EEE')}</Text>
        <Text style={[styles.dayNumber, isToday && styles.todayText]}>{format(date, 'd')}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Calendar', headerShown: true }} />
      <SafeAreaView style={styles.container}>
        <View style={styles.weekContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {getWeekDays().map(renderWeekDay)}
          </ScrollView>
        </View>

        <View style={styles.header}>
          <Text style={styles.headerTitle}>Today's Schedule</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowModal(true)}>
            <Ionicons name="add-circle" size={32} color="#007AFF" />
          </TouchableOpacity>
        </View>

        <FlatList
          data={getTodayEvents()}
          renderItem={renderEvent}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
          onRefresh={loadEvents}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No events scheduled for today</Text>
            </View>
          }
        />

        {/* Create Event Modal */}
        <Modal visible={showModal} animationType="slide" onRequestClose={() => setShowModal(false)}>
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={28} color="#007AFF" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>New Event</Text>
              <TouchableOpacity onPress={createEvent}>
                <Ionicons name="checkmark" size={28} color="#007AFF" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.inputLabel}>Title *</Text>
              <TextInput
                style={styles.input}
                value={newEvent.title}
                onChangeText={text => setNewEvent({ ...newEvent, title: text })}
                placeholder="Event title"
              />
              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={newEvent.description}
                onChangeText={text => setNewEvent({ ...newEvent, description: text })}
                placeholder="Event description"
                multiline
                numberOfLines={3}
              />
              <Text style={styles.inputLabel}>Location</Text>
              <TextInput
                style={styles.input}
                value={newEvent.location}
                onChangeText={text => setNewEvent({ ...newEvent, location: text })}
                placeholder="Event location"
              />
              <Text style={styles.inputLabel}>Attendees (comma-separated)</Text>
              <TextInput
                style={styles.input}
                value={newEvent.attendees}
                onChangeText={text => setNewEvent({ ...newEvent, attendees: text })}
                placeholder="john@example.com, jane@example.com"
              />
              <Text style={styles.inputLabel}>Date</Text>
              <Text style={styles.dateText}>{format(selectedDate, 'EEEE, MMMM d, yyyy')}</Text>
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
  weekContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingVertical: 12,
  },
  dayCell: {
    width: 60,
    alignItems: 'center',
    padding: 8,
    marginHorizontal: 4,
  },
  todayCell: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
  },
  dayName: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  todayText: {
    color: 'white',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    padding: 4,
  },
  listContent: {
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
    alignItems: 'center',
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
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  eventDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  eventDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  eventDetailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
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
    height: 80,
    textAlignVertical: 'top',
  },
  dateText: {
    fontSize: 16,
    color: '#007AFF',
    padding: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
  },
});
