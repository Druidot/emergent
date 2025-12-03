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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { getDB, getCurrentLanguage } from '../services/Database';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';

interface Note {
  id: number;
  title: string;
  content: string;
  language: string;
  created_at: number;
  is_voice_note: number;
}

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '' });
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('en-US');

  useEffect(() => {
    loadNotes();
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    const lang = await getCurrentLanguage();
    setCurrentLanguage(lang);
  };

  const loadNotes = async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<Note>('SELECT * FROM notes ORDER BY created_at DESC');
      setNotes(result);
    } catch (error) {
      console.error('Load notes error:', error);
    }
  };

  const saveNote = async () => {
    if (!newNote.title.trim()) {
      Alert.alert('Error', 'Please enter note title');
      return;
    }

    try {
      const db = getDB();
      const now = Date.now();
      await db.runAsync(
        'INSERT INTO notes (title, content, language, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        newNote.title,
        newNote.content,
        currentLanguage,
        now,
        now
      );
      setShowModal(false);
      setNewNote({ title: '', content: '' });
      loadNotes();
    } catch (error) {
      console.error('Save note error:', error);
      Alert.alert('Error', 'Failed to save note');
    }
  };

  const deleteNote = async (id: number) => {
    Alert.alert('Delete Note', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const db = getDB();
            await db.runAsync('DELETE FROM notes WHERE id = ?', id);
            loadNotes();
          } catch (error) {
            console.error('Delete error:', error);
          }
        },
      },
    ]);
  };

  const speakNote = async (note: Note) => {
    try {
      await Speech.speak(note.content, {
        language: note.language,
        pitch: 1.0,
        rate: 0.9,
      });
    } catch (error) {
      console.error('TTS error:', error);
      Alert.alert('Error', 'Text-to-speech failed');
    }
  };

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (error) {
      console.error('Recording error:', error);
      Alert.alert('Error', 'Failed to start recording');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setIsRecording(false);
      setRecording(null);
      Alert.alert('Success', 'Voice note recorded! (Feature in development)');
    } catch (error) {
      console.error('Stop recording error:', error);
    }
  };

  const renderNote = ({ item }: { item: Note }) => (
    <View style={styles.noteCard}>
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>{item.title}</Text>
        <View style={styles.noteActions}>
          <TouchableOpacity onPress={() => speakNote(item)} style={styles.actionBtn}>
            <Ionicons name="volume-high" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteNote(item.id)} style={styles.actionBtn}>
            <Ionicons name="trash" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.noteContent} numberOfLines={3}>
        {item.content}
      </Text>
      <Text style={styles.noteDate}>
        {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Notes', headerShown: true }} />
      <SafeAreaView style={styles.container}>
        <FlatList
          data={notes}
          renderItem={renderNote}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No notes yet</Text>
            </View>
          }
        />

        <View style={styles.fab}>
          <TouchableOpacity
            style={[styles.fabBtn, isRecording && styles.fabBtnRecording]}
            onPress={isRecording ? stopRecording : startRecording}
          >
            <Ionicons name={isRecording ? 'stop' : 'mic'} size={28} color="white" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.fabBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={28} color="white" />
          </TouchableOpacity>
        </View>

        <Modal visible={showModal} animationType="slide" onRequestClose={() => setShowModal(false)}>
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={28} color="#007AFF" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>New Note</Text>
              <TouchableOpacity onPress={saveNote}>
                <Ionicons name="checkmark" size={28} color="#007AFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              <TextInput
                style={styles.input}
                value={newNote.title}
                onChangeText={text => setNewNote({ ...newNote, title: text })}
                placeholder="Note title"
              />
              <TextInput
                style={[styles.input, styles.textArea]}
                value={newNote.content}
                onChangeText={text => setNewNote({ ...newNote, content: text })}
                placeholder="Note content"
                multiline
                numberOfLines={10}
              />
            </View>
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
  list: {
    padding: 16,
  },
  noteCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  noteActions: {
    flexDirection: 'row',
  },
  actionBtn: {
    marginLeft: 12,
  },
  noteContent: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  noteDate: {
    fontSize: 12,
    color: '#999',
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
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
  },
  fabBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  fabBtnRecording: {
    backgroundColor: '#FF3B30',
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
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  textArea: {
    height: 200,
    textAlignVertical: 'top',
  },
});
