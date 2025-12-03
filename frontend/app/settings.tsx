import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { getCurrentLanguage, setCurrentLanguage } from '../services/Database';
import { SUPPORTED_LANGUAGES } from '../constants/Languages';
import * as Speech from 'expo-speech';

export default function SettingsScreen() {
  const [currentLang, setCurrentLang] = useState('en-US');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    const lang = await getCurrentLanguage();
    setCurrentLang(lang);
  };

  const changeLanguage = async (langCode: string) => {
    try {
      await setCurrentLanguage(langCode);
      setCurrentLang(langCode);
      
      // Test TTS
      const lang = SUPPORTED_LANGUAGES.find(l => l.code === langCode);
      await Speech.speak(`Language changed to ${lang?.name}`, {
        language: langCode,
      });
      
      Alert.alert('Success', `Language changed to ${lang?.name}`);
    } catch (error) {
      console.error('Change language error:', error);
      Alert.alert('Error', 'Failed to change language');
    }
  };

  const renderLanguage = ({ item }: { item: typeof SUPPORTED_LANGUAGES[0] }) => (
    <TouchableOpacity
      style={[
        styles.langCard,
        currentLang === item.code && styles.langCardActive,
      ]}
      onPress={() => changeLanguage(item.code)}
    >
      <Text style={styles.langFlag}>{item.flag}</Text>
      <Text style={styles.langName}>{item.name}</Text>
      {currentLang === item.code && (
        <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
      )}
    </TouchableOpacity>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Settings', headerShown: true }} />
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Select Language</Text>
          <Text style={styles.headerSubtitle}>56 languages supported</Text>
        </View>

        <FlatList
          data={SUPPORTED_LANGUAGES}
          renderItem={renderLanguage}
          keyExtractor={item => item.code}
          contentContainerStyle={styles.list}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>✅ Offline App</Text>
          <Text style={styles.footerText}>Version 1.0.0</Text>
        </View>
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
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  list: {
    padding: 16,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  langCardActive: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  langFlag: {
    fontSize: 32,
    marginRight: 16,
  },
  langName: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginVertical: 4,
  },
});
