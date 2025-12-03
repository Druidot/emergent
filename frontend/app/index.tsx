import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>🎤 Multilingual Notes & Calendar</Text>
      <Text style={styles.subtitle}>56 Languages • Voice Notes • TTS</Text>
      <Text style={styles.info}>
        {'\n'}✅ Standalone App (No Internet Needed)
        {'\n'}✅ Local SQLite Database
        {'\n'}✅ Text-to-Speech in 56 Languages
        {'\n'}✅ Voice Recording
        {'\n'}✅ Calendar with Voice Reminders
        {'\n\n'}Infrastructure Ready!
        {'\n'}UI Screens: In Progress...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  info: {
    fontSize: 16,
    color: '#333',
    lineHeight: 28,
  },
});
