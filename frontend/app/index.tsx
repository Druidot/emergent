import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { initDB, seedSampleData } from '../services/Database';

export default function Index() {
  useEffect(() => {
    const init = async () => {
      try {
        await initDB();
        console.log('Database ready');
      } catch (error) {
        console.error('Init error:', error);
      }
    };
    init();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="mic" size={64} color="#007AFF" />
        <Text style={styles.title}>Multilingual Notes</Text>
        <Text style={styles.subtitle}>56 Languages • Voice & Text</Text>
      </View>

      <View style={styles.features}>
        <Link href="/notes" asChild>
          <TouchableOpacity style={styles.card}>
            <Ionicons name="document-text" size={40} color="#007AFF" />
            <Text style={styles.cardTitle}>Notes</Text>
            <Text style={styles.cardDesc}>Text & Voice Notes</Text>
          </TouchableOpacity>
        </Link>

        <Link href="/calendar" asChild>
          <TouchableOpacity style={styles.card}>
            <Ionicons name="calendar" size={40} color="#34C759" />
            <Text style={styles.cardTitle}>Calendar</Text>
            <Text style={styles.cardDesc}>Events & Reminders</Text>
          </TouchableOpacity>
        </Link>

        <Link href="/settings" asChild>
          <TouchableOpacity style={styles.card}>
            <Ionicons name="settings" size={40} color="#FF9500" />
            <Text style={styles.cardTitle}>Settings</Text>
            <Text style={styles.cardDesc}>Language & More</Text>
          </TouchableOpacity>
        </Link>
      </View>

      <Text style={styles.footer}>✅ 100% Offline • No Internet Required</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  features: {
    flex: 1,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
  },
  cardDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  footer: {
    textAlign: 'center',
    fontSize: 14,
    color: '#34C759',
    fontWeight: '600',
  },
});
