// Native Google Sign-In → returns the Google ID token for the backend to verify.
//
// IMPORTANT: @react-native-google-signin/google-signin is a NATIVE module. It
// calls TurboModuleRegistry.getEnforcing('RNGoogleSignin') at import scope, which
// THROWS in Expo Go (the module isn't in the Expo Go binary) and would crash the
// whole app on startup. So we lazy-require it only when the user actually taps
// Google — real dev/EAS builds only. In Expo Go the tap fails gracefully
// (caught by the caller) instead of taking down the app.
import { GOOGLE_WEB_CLIENT_ID } from '../constants/config';

let configured = false;

function loadGoogleSignin() {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('@react-native-google-signin/google-signin');
  if (!configured) {
    mod.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    configured = true;
  }
  return mod;
}

// Opens the Google sheet and returns the ID token, or null if the user cancelled.
export async function signInWithGoogle(): Promise<string | null> {
  const { GoogleSignin, isSuccessResponse } = loadGoogleSignin();
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null; // user dismissed the sheet
  const idToken = response.data.idToken;
  if (!idToken) throw new Error('Google did not return an ID token');
  return idToken;
}
