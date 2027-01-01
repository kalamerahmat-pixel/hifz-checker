# Firebase Authentication setup

This branch adds an authentication entry page without changing the Quran-recitation checker.

## Included
- Email/password account creation and sign-in.
- Email verification before email/password access.
- Google sign-in.
- Password reset email.
- Existing checker is opened after successful sign-in.

## Required Firebase setup
1. Create or select a Firebase project.
2. Add a **Web App** in Project settings and copy its web configuration.
3. Copy `firebase-config.example.js` to `firebase-config.js` and replace the placeholder values.
4. In Firebase Console → Authentication → Sign-in method, enable **Email/Password** and **Google**.
5. In Authentication → Settings → Authorized domains, add the GitHub Pages hostname used by this project.
6. Serve the site over HTTPS (GitHub Pages is HTTPS).

## Important limitations
- Authentication is not active until a real Firebase Web App configuration is supplied.
- Do not add service-account keys, private keys, or admin credentials to this static repository.
- This is sign-in only. It does not yet create teacher/student role permissions or protect Firestore data. A role must never be trusted from a client-side dropdown. Teacher roles and data access require server-enforced Firestore Security Rules and a trusted admin assignment process.
- GitHub Pages is static hosting; it cannot securely host privileged server-side code.

## Deployment
The `firebase-config.js` file is intentionally not committed. Add it through a secure deployment process or a local untracked file. If using GitHub Pages, remember that browser Firebase configuration is public by design; security must come from Firebase Authentication and Security Rules, not hiding the web config.
