import { Redirect } from 'expo-router';

/** Android also opens the address that ends Google sign-in as a link. lib/google.ts does the work; this only avoids a "not found" screen. */
export default function GoogleReturn() {
  return <Redirect href="/" />;
}
