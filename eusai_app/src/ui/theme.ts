import { StyleSheet, Text, type TextStyle } from 'react-native';
import React from 'react';

// Bright, solid colour on calm dark surfaces. No gradients, glass or glow. Every module has its own colour
// (see MODULE), and red, orange, amber and green also carry status. The top of a screen has one quiet indigo tint that fades into the page.
export const c = {
  bg: '#10121A', card: '#1A1D29', raised: '#272B3B', line: '#2C3144', text: '#F3F4F8', soft: '#D3D6E2', sub: '#AEB3C5', dim: '#949AAF',
  brand: '#5A5CE6', accent: '#A9ABFF', red: '#FF7683', orange: '#FF9D63', amber: '#FFC65C', green: '#45D694', blue: '#62ADFF', violet: '#B591FF', cyan: '#41CFDC', pink: '#F784BE', grey: '#A6ACBE',
  tint: '#23264F', onHero: '#C9CCE4', dot: '#E0394D',
};
/** Solid fills for avatars. Each is dark enough for a white symbol. */
export const SOLID = { red: '#D83A4E', orange: '#CF5A1C', amber: '#B97408', green: '#14905D', blue: '#2C77D8', violet: '#7D4FE0', cyan: '#0E8799', pink: '#C73B88', indigo: '#5A5CE6', grey: '#5C6379' };
export type Hue = keyof typeof SOLID;
const MODULE: Record<string, Hue> = {
  checkbox: 'indigo', briefcase: 'blue', flag: 'violet', videocam: 'pink', warning: 'red', wallet: 'orange', business: 'cyan', 'document-text': 'green', school: 'orange', layers: 'green', time: 'grey', create: 'green',
  'bar-chart': 'blue', sparkles: 'violet', library: 'indigo', notifications: 'pink', compass: 'cyan', people: 'blue', calendar: 'green', 'id-card': 'violet', storefront: 'orange', 'shield-checkmark': 'red', 'document-attach': 'blue',
  megaphone: 'amber', chatbubble: 'green', chatbubbles: 'green', 'chatbubble-ellipses': 'green', image: 'pink', attach: 'blue', at: 'violet', flame: 'orange', trophy: 'amber', ribbon: 'amber', cash: 'green', 'trending-up': 'green', 'folder-open': 'amber', hourglass: 'amber', search: 'blue', print: 'blue',
};
const BRIGHT = Object.fromEntries((['red', 'orange', 'amber', 'green', 'blue', 'violet', 'cyan', 'pink', 'grey'] as const).map(k => [c[k], k])) as Record<string, Hue>;
/** An icon's colour: the status colour given, or else its module's own. */
export const inkFor = (icon: string, color?: string): string => { const hue = MODULE[icon.replace('-outline', '')]; return color && BRIGHT[color] ? color : hue && hue !== 'indigo' ? c[hue] : c.accent; };
/** Space between the edge of the screen and its content. Coloured fields run past it to the edge. */
export const GUTTER = 20;
/** Mixes two #RRGGBB colours; 0 gives the first, 1 the second. */
export const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** Text at the top of a screen is lighter, to read well on the tint. */
export const OnHero = React.createContext(false);

const FAMILY: Record<string, string> = { '400': 'Geist_400Regular', '500': 'Geist_500Medium', '600': 'Geist_600SemiBold', '700': 'Geist_700Bold' };
export const font = (weight: '400' | '500' | '600' | '700' = '400') => FAMILY[weight];

type TV = 'figure' | 'display' | 'title' | 'number' | 'h2' | 'body' | 'sub' | 'small' | 'label';
/** The whole type scale. Screens pick a step from here and don't set their own sizes. */
const ty: Record<TV, TextStyle> = {
  figure: { color: c.text, fontSize: 46, lineHeight: 50, fontWeight: '700', letterSpacing: -2, fontVariant: ['tabular-nums'] },
  display: { color: c.text, fontSize: 34, lineHeight: 38, fontWeight: '700', letterSpacing: -0.8 },
  title: { color: c.text, fontSize: 22, lineHeight: 29, fontWeight: '600', letterSpacing: -0.4 },
  number: { color: c.text, fontSize: 24, lineHeight: 30, fontWeight: '600', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  h2: { color: c.text, fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
  body: { color: c.text, fontSize: 15, lineHeight: 22 },
  sub: { color: c.sub, fontSize: 14, lineHeight: 20 },
  small: { color: c.dim, fontSize: 13, lineHeight: 18 },
  label: { color: c.sub, fontSize: 11, lineHeight: 14, fontWeight: '500' },
};
/** All text in the app. Geist has one file per weight, so the weight picks the file. */
export function T({ v = 'body', color, style, ...p }: { v?: TV; color?: string } & React.ComponentProps<typeof Text>) {
  const hero = React.useContext(OnHero);
  const { fontWeight, ...flat } = StyleSheet.flatten([ty[v], hero ? { color: v === 'sub' || v === 'small' ? c.onHero : '#fff' } : null, color ? { color } : null, style]) as TextStyle;
  return React.createElement(Text, { ...p, style: [flat, { fontFamily: FAMILY[String(fontWeight || '400')] || FAMILY['400'] }] });
}
