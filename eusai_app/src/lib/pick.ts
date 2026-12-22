import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';
import { fileUrl, uploadFile, type PickedFile } from './api';

const MAX = 20 * 1024 * 1024;
export interface Uploaded { url: string; name: string; size: number; type: string }

export async function pickFile(): Promise<PickedFile | null> {
  const r = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  if (r.canceled) return null;
  const a = r.assets[0];
  if (a.size && a.size > MAX) throw new Error('Files can be up to 20 MB.');
  return { uri: a.uri, name: a.name, mimeType: a.mimeType, file: a.file };
}
export async function pickPhoto(aspect?: [number, number]): Promise<PickedFile | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: !!aspect, aspect });
  if (r.canceled) return null;
  const a = r.assets[0];
  return { uri: a.uri, name: a.fileName || 'photo.jpg', mimeType: a.mimeType || 'image/jpeg', file: a.file };
}
/** Picks a file and uploads it; null if the person backed out. */
export async function pickAndUpload(photo = false) {
  const f = await (photo ? pickPhoto() : pickFile());
  return f ? uploadFile<Uploaded>('/api/upload', f) : null;
}
export const openLink = (url?: string | null) => {
  const full = fileUrl(url);
  // only open web, mail and phone links: these addresses are typed in by people
  if (full && /^(https?:|mailto:|tel:)/i.test(full)) Linking.openURL(full).catch(() => {});
};
