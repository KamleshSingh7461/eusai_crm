import { Stack } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { c } from '@/ui';
import { NotificationHost } from '@/ui/NotificationHost';
import { font } from '@/ui/theme';

// Screens a role can't open are guarded here, so a link or notification can't reach them either.
export default function AppLayout() {
  const { access: a } = useAuth();
  return <>
    <NotificationHost />
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg, borderBottomWidth: 0 } as { backgroundColor: string }, headerTintColor: c.text, headerShadowVisible: false, headerTitleStyle: { fontFamily: font('600'), fontSize: 20 }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="alerts" options={{ title: 'Alerts' }} />
      <Stack.Screen name="task/[id]" options={{ title: 'Task' }} />
      <Stack.Screen name="projects" options={{ title: 'Projects' }} />
      <Stack.Screen name="project/[id]" options={{ title: 'Project' }} />
      <Stack.Screen name="milestones" options={{ title: 'Milestones' }} />
      <Stack.Screen name="issues" options={{ title: 'Issues' }} />
      <Stack.Screen name="chat/[id]" options={{ title: 'Messages' }} />
      <Stack.Screen name="meetings" options={{ title: 'Meetings' }} />
      <Stack.Screen name="recent" options={{ title: 'Recents' }} />
      <Stack.Screen name="search" options={{ title: 'Search' }} />
      <Stack.Screen name="reports" options={{ title: 'Reports' }} />
      <Stack.Screen name="library" options={{ title: 'Library' }} />
      <Stack.Screen name="wiki/[id]" options={{ title: 'Page' }} />
      <Stack.Screen name="assistant" options={{ title: 'EUSAI AI' }} />
      <Stack.Screen name="welcome" options={{ title: 'Getting started' }} />
      <Stack.Screen name="notes" options={{ title: 'Notes' }} />
      <Stack.Screen name="expenses" options={{ title: 'My expenses' }} />
      <Stack.Screen name="holidays" options={{ title: 'Holidays' }} />
      <Stack.Screen name="spaces" options={{ title: 'Departments' }} />
      <Stack.Screen name="space/[id]" options={{ title: 'Department' }} />
      <Stack.Screen name="universities" options={{ title: 'Universities' }} />
      <Stack.Screen name="reminders" options={{ title: 'Reminders' }} />
      <Stack.Screen name="profile" options={{ title: 'Profile' }} />
      <Stack.Screen name="person/[id]" options={{ title: 'Person' }} />
      <Stack.Protected guard={a.submitsReports || a.manager}><Stack.Screen name="report-submit" options={{ title: 'Daily report' }} /></Stack.Protected>
      <Stack.Protected guard={a.resources}><Stack.Screen name="resources" options={{ title: 'Resources' }} /></Stack.Protected>
      <Stack.Protected guard={a.team}><Stack.Screen name="team" options={{ title: 'Team' }} /></Stack.Protected>
      <Stack.Protected guard={a.employeeIds}><Stack.Screen name="employee-ids" options={{ title: 'Employee IDs' }} /><Stack.Screen name="employee/[id]" options={{ title: 'Employment' }} /></Stack.Protected>
      <Stack.Protected guard={a.companies}><Stack.Screen name="companies" options={{ title: 'Companies' }} /></Stack.Protected>
      <Stack.Protected guard={a.admin}><Stack.Screen name="admin" options={{ title: 'System admin' }} /></Stack.Protected>
    </Stack>
  </>;
}
