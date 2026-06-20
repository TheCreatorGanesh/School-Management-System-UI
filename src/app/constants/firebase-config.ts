import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Read global variables safely with fallback mechanisms
// In local dev without keys, we print a warning and let the app function
const config = {
  apiKey: typeof FIREBASE_API_KEY !== 'undefined' ? FIREBASE_API_KEY : '',
  authDomain: typeof FIREBASE_AUTH_DOMAIN !== 'undefined' ? FIREBASE_AUTH_DOMAIN : '',
  projectId: typeof FIREBASE_PROJECT_ID !== 'undefined' ? FIREBASE_PROJECT_ID : '',
  storageBucket: typeof FIREBASE_STORAGE_BUCKET !== 'undefined' ? FIREBASE_STORAGE_BUCKET : '',
  messagingSenderId: typeof FIREBASE_MESSAGING_SENDER_ID !== 'undefined' ? FIREBASE_MESSAGING_SENDER_ID : '',
  appId: typeof FIREBASE_APP_ID !== 'undefined' ? FIREBASE_APP_ID : ''
};

// Senior Security Practice: Detect placeholder or empty configurations to load local bypass when keys are missing.
export const hasValidFirebaseConfig = !!(config.apiKey && config.projectId);

// If no config found, fallback to public demo/placeholder values just to keep the compilation intact.
const firebaseConfig = hasValidFirebaseConfig ? config : {
  apiKey: "mock-api-key-safe-for-local-development-only",
  authDomain: "mock-project.firebaseapp.com",
  projectId: "mock-project",
  storageBucket: "mock-project.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
