import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import DemoModal from '../../src/components/DemoModal';
import { HardDrive, Folder, FileText, File } from 'lucide-react-native';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface DriveItem {
  id: string;
  name: string;
  type: string;
  color: string;
}

export default function DriveScreen() {
  const { colors } = useTheme();
  const [items, setItems] = useState<DriveItem[]>([]);
  const [usedTb, setUsedTb] = useState(4.2);
  const [totalTb, setTotalTb] = useState(10);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalFeature, setModalFeature] = useState('');

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/drive`)
      .then(r => r.json())
      .then(data => {
        setItems(data.items || []);
        setUsedTb(data.used_tb || 4.2);
        setTotalTb(data.total_tb || 10);
      })
      .catch(() => {
        setItems([
          { id: '1', name: 'Financials', type: 'folder', color: '#F59E0B' },
          { id: '2', name: 'Legal Docs', type: 'folder', color: '#3B82F6' },
          { id: '3', name: 'Marketing', type: 'folder', color: '#10B981' },
          { id: '4', name: 'Board Decks', type: 'folder', color: '#8B5CF6' },
          { id: '5', name: 'Q3_Report.pdf', type: 'pdf', color: '#EF4444' },
          { id: '6', name: 'Notes.docx', type: 'doc', color: '#3B82F6' },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const openDemo = (name: string) => {
    setModalFeature(name);
    setModalVisible(true);
  };

  const getIcon = (type: string, color: string) => {
    switch (type) {
      case 'folder': return <Folder size={32} color={color} />;
      case 'pdf': return <FileText size={32} color={color} />;
      default: return <File size={32} color={color} />;
    }
  };

  const progressPercent = (usedTb / totalTb) * 100;

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Drive Files" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Header title="Drive Files" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Drive Stats */}
        <View testID="drive-stats" style={[styles.statsContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statsRow}>
            <View style={styles.statsLeft}>
              <HardDrive size={18} color={colors.accent} />
              <Text style={[styles.statsLabel, { color: colors.textPrimary }]}>Google Drive Mounted</Text>
            </View>
            <Text style={[styles.statsUsage, { color: colors.textSecondary }]}>{usedTb} TB / {totalTb} TB</Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
            <View style={[styles.progressBar, { width: `${progressPercent}%`, backgroundColor: colors.accent }]} />
          </View>
        </View>

        {/* Folder/File Grid */}
        <View style={styles.folderGrid}>
          {items.map((item) => (
            <TouchableOpacity
              key={item.id}
              testID={`drive-item-${item.id}`}
              activeOpacity={0.7}
              onPress={() => openDemo(item.type === 'folder' ? 'Open Folder' : 'Preview File')}
              style={[styles.folderCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              {getIcon(item.type, item.color)}
              <Text style={[styles.folderName, { color: colors.textPrimary }]} numberOfLines={1}>{item.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <DemoModal visible={modalVisible} featureName={modalFeature} onClose={() => setModalVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  statsContainer: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statsLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  statsUsage: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  folderGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  folderCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  folderName: {
    fontSize: 13,
    fontWeight: '600',
  },
});
