import React from 'react';
import { Tabs } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { LayoutGrid, Calendar, HardDrive, Activity } from 'lucide-react-native';

function CommandIcon({ color, size }: { color: string; size: number }) {
  return <LayoutGrid size={size} color={color} />;
}

function CalendarIcon({ color, size }: { color: string; size: number }) {
  return <Calendar size={size} color={color} />;
}

function DriveIcon({ color, size }: { color: string; size: number }) {
  return <HardDrive size={size} color={color} />;
}

function AgentsIcon({ color, size }: { color: string; size: number }) {
  return <Activity size={size} color={color} />;
}

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Command',
          tabBarIcon: CommandIcon,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: CalendarIcon,
        }}
      />
      <Tabs.Screen
        name="drive"
        options={{
          title: 'Drive',
          tabBarIcon: DriveIcon,
        }}
      />
      <Tabs.Screen
        name="agents"
        options={{
          title: 'Agents',
          tabBarIcon: AgentsIcon,
        }}
      />
    </Tabs>
  );
}
