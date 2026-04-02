import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import Header from '../../src/components/Header';
import { HardDrive, Folder, FileText, File, Upload, Trash2 } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';
import { readAsStringAsync } from 'expo-file-system';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface DriveItem {
  id: string;
  name: string;
  type: string;
  color: string;
  size_bytes: number;
  has_content: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export default function DriveScreen() {
  const { colors } = useTheme();
  const [items, setItems] = useState<DriveItem[]>([]);
  const [usedBytes, setUsedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(10_000_000_000);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchFiles = useCallback(async () => {
    try {
      const resp = await fetch(`${BACKEND_URL}/api/drive/files`);
      const data = await resp.json();
      setItems(data.items || []);
      setUsedBytes(data.used_bytes || 0);
      setTotalBytes(data.total_bytes || 10_000_000_000);
    } catch { /* keep current */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      setUploading(true);

      // Read file as base64
      let contentBase64 = '';
      if (asset.uri) {
        try {
          contentBase64 = await readAsStringAsync(asset.uri, {
            encoding: 'base64' as any,
          });
        } catch {
          contentBase64 = '';
        }
      }

      const ext = (asset.name || 'file').split('.').pop()?.toLowerCase() || '';
      const fileType = ext === 'pdf' ? 'pdf' : ['doc', 'docx', 'txt', 'md'].includes(ext) ? 'doc' : 'file';
      const colorMap: Record<string, string> = { pdf: '#EF4444', doc: '#3B82F6', file: '#8B5CF6' };

      const resp = await fetch(
        `${BACKEND_URL}/api/drive/upload?name=${encodeURIComponent(asset.name || 'File')}&file_type=${fileType}&color=${encodeURIComponent(colorMap[fileType] || '#3B82F6')}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content_base64: contentBase64 }),
        }
      );

      if (resp.ok) {
        fetchFiles();
      } else {
        Alert.alert('Error', 'Upload failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Could not upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await fetch(`${BACKEND_URL}/api/drive/files/${id}`, { method: 'DELETE' });
      fetchFiles();
    } catch {
      Alert.alert('Error', 'Failed to delete');
    }
  };

  const getIcon = (type: string, color: string) => {
    switch (type) {
      case 'folder': return <Folder size={28} color={color} />;
      case 'pdf': return <FileText size={28} color={color} />;
      default: return <File size={28} color={color} />;
    }
  };

  const progressPercent = totalBytes > 0 ? (usedBytes / totalBytes) * 100 : 0;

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
              <Text style={[styles.statsLabel, { color: colors.textPrimary }]}>Local Drive</Text>
            </View>
            <Text style={[styles.statsUsage, { color: colors.textSecondary }]}>{formatBytes(usedBytes)} / {formatBytes(totalBytes)}</Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
            <View style={[styles.progressBar, { width: `${Math.min(progressPercent, 100)}%`, backgroundColor: colors.accent }]} />
          </View>
        </View>

        {/* Upload Button */}
        <TouchableOpacity
          testID="upload-file-btn"
          onPress={handleUpload}
          disabled={uploading}
          style={[styles.uploadBtn, { backgroundColor: colors.accent }]}
        >
          {uploading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Upload size={18} color="#FFF" />
              <Text style={styles.uploadBtnText}>Upload File</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Folder/File Grid */}
        <View style={styles.folderGrid}>
          {items.map((item) => (
            <View key={item.id} style={[styles.folderCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardTop}>
                {getIcon(item.type, item.color)}
                {item.has_content && (
                  <TouchableOpacity testID={`delete-file-${item.id}`} onPress={() => handleDelete(item.id, item.name)} style={styles.deleteBtn}>
                    <Trash2 size={14} color={colors.danger} />
                  </TouchableOpacity>
                )}
              </View>
              <Text style={[styles.folderName, { color: colors.textPrimary }]} numberOfLines={1}>{item.name}</Text>
              {item.size_bytes > 0 && (
                <Text style={[styles.fileSize, { color: colors.textSecondary }]}>{formatBytes(item.size_bytes)}</Text>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  statsContainer: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  statsLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statsLabel: { fontSize: 14, fontWeight: '700' },
  statsUsage: { fontSize: 12, fontFamily: 'monospace' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 3 },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, marginBottom: 16 },
  uploadBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  folderGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  folderCard: { width: '48%', borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  deleteBtn: { padding: 4 },
  folderName: { fontSize: 13, fontWeight: '600' },
  fileSize: { fontSize: 11, marginTop: 2, fontFamily: 'monospace' },
});
