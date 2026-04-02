import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Modal, StyleSheet, Animated, TouchableOpacity, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { CheckCircle, X } from 'lucide-react-native';

const AI_ORB_URL = process.env.EXPO_PUBLIC_AI_ORB_URL || 'https://static.prod-images.emergentagent.com/jobs/7e45ec06-7110-4a9e-b81c-678ad3ea7cdc/images/49e569720caf9aa47831a3c8d9de6c23d0ac481b674d14dba1580ac040a8389a.png';

const STEPS = [
  'Initializing module...',
  'Connecting to API...',
  'Processing request...',
  'Verifying output...',
];

interface Props {
  visible: boolean;
  featureName: string;
  onClose: () => void;
}

export default function DemoModal({ visible, featureName, onClose }: Props) {
  const { colors } = useTheme();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (visible) {
      setStep(0);
      setDone(false);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
      ]).start();

      const timers: ReturnType<typeof setTimeout>[] = [];
      STEPS.forEach((_, i) => {
        timers.push(setTimeout(() => setStep(i), i * 400));
      });
      timers.push(setTimeout(() => setDone(true), STEPS.length * 400 + 200));
      return () => timers.forEach(clearTimeout);
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
        <Animated.View style={[
          styles.modal,
          { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}>
          <TouchableOpacity testID="demo-modal-close" style={styles.closeBtn} onPress={onClose}>
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <Text style={[styles.title, { color: colors.textPrimary }]}>{featureName}</Text>

          <Image source={{ uri: AI_ORB_URL }} style={styles.orb} resizeMode="contain" />

          {!done ? (
            <View style={styles.stepsContainer}>
              {STEPS.slice(0, step + 1).map((s, i) => (
                <Text key={i} style={[styles.stepText, { color: i === step ? colors.accent : colors.textSecondary }]}>
                  {'>'} {s}
                </Text>
              ))}
            </View>
          ) : (
            <View style={styles.successContainer}>
              <CheckCircle size={48} color={colors.success} />
              <Text style={[styles.successText, { color: colors.success }]}>Task Complete</Text>
              <TouchableOpacity
                testID="demo-modal-done-btn"
                style={[styles.doneBtn, { backgroundColor: colors.accent }]}
                onPress={onClose}
              >
                <Text style={styles.doneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modal: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  orb: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  stepsContainer: {
    width: '100%',
    gap: 6,
  },
  stepText: {
    fontFamily: 'monospace',
    fontSize: 13,
  },
  successContainer: {
    alignItems: 'center',
    gap: 12,
  },
  successText: {
    fontSize: 18,
    fontWeight: '700',
  },
  doneBtn: {
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
