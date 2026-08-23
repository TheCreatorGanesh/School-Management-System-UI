# Firebase Auth Security Rules (UI)

This rule enforces the security guidelines for the Firebase Authentication integration in the School Management System UI.

## Core Constraints

1. **API Key Security**:
   - The Firebase client config (`firebaseConfig` or environment variables) is public, but the API Key must be restricted in the Firebase Console (via Google Cloud Console) to authorized HTTP referrers only (e.g. `http://localhost:4200` for development and your production domain).
   
2. **Offline Simulation Mode**:
   - Maintain the Shift-click gesture or similar developer fallback mechanism for mock sign-ins so that local development can continue offline or without a configured Firebase project.
