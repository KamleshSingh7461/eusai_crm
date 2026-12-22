import { router } from 'expo-router';
import { View } from 'react-native';
import { c, Card, Row, Screen, T } from '@/ui';

const STEPS: [string, string, string][] = [
  ['Check your home screen', 'See your tasks, milestones and anything overdue.', '/'],
  ['Open your departments', 'Find the projects, people and pages you work with.', '/spaces'],
  ['Look at your tasks', 'Move them along as you work, and attach proof when they are done.', '/tasks'],
  ['Send your daily report', 'Reports are accepted from 5:00 PM to 11:59 PM IST.', '/reports'],
  ['Ask EUSAI AI', 'Get a quick answer about your tasks and reports.', '/assistant'],
];
export default function Welcome() {
  return <Screen><T v="display">Welcome to EUSAI</T><T v="sub">Projects, tasks, reports and messages for your team, in one place.</T>{STEPS.map(([title, text, to], i) => <Card key={to} onPress={() => router.push(to as any)}><Row style={{ gap: 16 }}><T v="figure" color={[c.orange, c.cyan, c.blue, c.green, c.violet][i]} style={{ width: 34 }}>{i + 1}</T><View style={{ flex: 1 }}><T v="h2">{title}</T><T v="sub">{text}</T></View></Row></Card>)}</Screen>;
}
