import { router } from 'expo-router';

/** Opens the app screen that matches a web address stored on a notification or a recent item. */
export function openWebPath(link?: string | null) {
  if (!link) return;
  const [path, query = ''] = link.replace(/^https?:\/\/[^/]+/, '').split('?');
  const [section, id] = path.split('/').filter(Boolean);
  const channel = /(?:^|&)channelId=([^&]+)/.exec(query)?.[1];
  const to: Record<string, string> = {
    projects: id && id !== 'new' ? `/project/${id}` : '/projects', spaces: id ? `/space/${id}` : '/spaces', wiki: id ? `/wiki/${id}` : '/library',
    team: id ? `/person/${id}` : '/team', inbox: channel ? `/chat/${channel}` : '/messages', messenger: channel ? `/chat/${channel}` : '/messages',
    tasks: id ? `/task/${id}` : '/tasks', milestones: '/milestones', issues: '/issues', meetings: '/meetings', holidays: '/holidays', profile: '/profile', reminders: '/reminders', issue: '/issues', expenses: '/expenses', library: '/library',
    reports: id === 'submit' ? '/report-submit' : '/reports', 'employee-ids': '/employee-ids', companies: '/companies', universities: '/universities', resources: '/resources', admin: id === 'reports' ? '/admin?view=reports' : '/admin',
  };
  router.push((to[section] || '/') as any);
}
