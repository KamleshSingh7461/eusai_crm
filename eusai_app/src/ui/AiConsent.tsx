import { View } from 'react-native';
import { openLink } from '@/lib/pick';
import { useMe } from '@/lib/auth';
import { Button, c, T } from '@/ui';

/** Asked once, before anything is sent. It names who receives the data and what is in it. */
export function AiConsent({ onAllow, onDecline }: { onAllow: () => void; onDecline: () => void }) {
  const wide = ['DIRECTOR', 'MANAGEMENT'].includes(useMe().role);
  return (
    <View style={{ gap: 14 }}>
      <T v="title">Allow EUSAI AI to use Google Gemini?</T>
      <T color={c.soft}>EUSAI AI gets its answers from Google Gemini, a service run by Google. Each time you use it, Google receives:</T>
      <View style={{ gap: 8 }}>
        {['Your question and the recent messages in that AI chat', 'Your first name and role', wide ? "A summary of work data: colleagues' names, who has sent a daily report, project and department names, and task counts" : 'Counts of your tasks, reports and team'].map(x => <T key={x} v="sub" color={c.soft}>{`•  ${x}`}</T>)}
      </View>
      <T v="sub">Your messages with colleagues are not sent. You can turn this off at any time in your profile.</T>
      <View style={{ gap: 4, marginTop: 6 }}>
        <Button title="Allow" onPress={onAllow} />
        <Button kind="plain" title="Not now" onPress={onDecline} />
        <Button kind="plain" small title="Read the privacy policy" onPress={() => openLink('/privacy')} />
      </View>
    </View>
  );
}
