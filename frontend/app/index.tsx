import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Link } from 'expo-router';

export default function Index() {
  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <View style={styles.header}>
          <Ionicons name="briefcase" size={64} color="#007AFF" />
          <Text style={styles.title}>AI Executive Secretary</Text>
          <Text style={styles.subtitle}>Your intelligent assistant for CEO workflows</Text>
        </View>

        <View style={styles.featuresContainer}>
          <Link href="/chat" asChild>
            <TouchableOpacity style={styles.featureCard}>
              <Ionicons name="chatbubble" size={40} color="#007AFF" />
              <Text style={styles.featureTitle}>AI Chat</Text>
              <Text style={styles.featureDesc}>Talk to your AI secretary</Text>
            </TouchableOpacity>
          </Link>

          <Link href="/emails" asChild>
            <TouchableOpacity style={styles.featureCard}>
              <Ionicons name="mail" size={40} color="#007AFF" />
              <Text style={styles.featureTitle}>Emails</Text>
              <Text style={styles.featureDesc}>Manage & summarize emails</Text>
            </TouchableOpacity>
          </Link>

          <Link href="/calendar" asChild>
            <TouchableOpacity style={styles.featureCard}>
              <Ionicons name="calendar" size={40} color="#007AFF" />
              <Text style={styles.featureTitle}>Calendar</Text>
              <Text style={styles.featureDesc}>Schedule meetings</Text>
            </TouchableOpacity>
          </Link>

          <Link href="/tasks" asChild>
            <TouchableOpacity style={styles.featureCard}>
              <Ionicons name="checkbox" size={40} color="#007AFF" />
              <Text style={styles.featureTitle}>Tasks</Text>
              <Text style={styles.featureDesc}>Track your todos</Text>
            </TouchableOpacity>
          </Link>

          <Link href="/dashboard" asChild>
            <TouchableOpacity style={styles.featureCard}>
              <Ionicons name="stats-chart" size={40} color="#007AFF" />
              <Text style={styles.featureTitle}>Dashboard</Text>
              <Text style={styles.featureDesc}>View insights & reports</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </SafeAreaProvider>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  featuresContainer: {
    flex: 1,
  },
  featureCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 20,
    flex: 1,
  },
  featureDesc: {
    fontSize: 14,
    color: '#666',
  },
});
