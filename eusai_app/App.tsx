import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthProvider, useAuth } from './src/auth';
import { colors } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import ListScreen from './src/screens/ListScreen';
import MoreScreen from './src/screens/MoreScreen';

const Tab = createBottomTabNavigator();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.card, border: colors.border, primary: colors.accent, text: colors.text } };

const Tasks = () => <ListScreen path="/api/tasks" pick={(j) => (Array.isArray(j) ? j : j.tasks ?? [])}
  title={(t) => t.title} subtitle={(t) => String(t.status ?? '')} />;
const Projects = () => <ListScreen path="/api/projects" pick={(j) => (Array.isArray(j) ? j : j.projects ?? [])}
  title={(p) => p.name ?? p.title} subtitle={(p) => String(p.status ?? '')} />;
const People = () => <ListScreen path="/api/team" pick={(j) => (Array.isArray(j) ? j : j.members ?? j.users ?? [])}
  title={(u) => u.name ?? u.email} subtitle={(u) => `${u.role ?? ''}`} />;

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center' }}><ActivityIndicator color={colors.accent} /></View>;
  if (!user) return <LoginScreen />;
  return (
    <NavigationContainer theme={theme}>
      <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.accent }}>
        <Tab.Screen name="Tasks" component={Tasks} />
        <Tab.Screen name="Projects" component={Projects} />
        <Tab.Screen name="People" component={People} />
        <Tab.Screen name="More" component={MoreScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return <AuthProvider><StatusBar style="light" /><Root /></AuthProvider>;
}
