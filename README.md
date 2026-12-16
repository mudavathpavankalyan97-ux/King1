# TaskFlow — Daily Task Manager

A responsive React + Vite task manager with Firebase Authentication and Cloud Firestore.

## Included
- Email/password signup and login
- Google popup sign-in
- Password reset email
- Auth-state-aware protected app
- User-scoped Firestore task CRUD
- Task search, filters, calendar date selection, projects and progress
- Peach / pink / lavender design with dark mode
- Mobile-responsive layout

## Requirements
- Node.js 18 or newer
- A Firebase project

## 1. Install
```bash
npm install
```

## 2. Configure Firebase
In Firebase Console:
1. Create a project.
2. Add a Web app and copy its Firebase config.
3. Authentication → Sign-in method: enable Email/Password and Google.
4. Authentication → Settings → Authorized domains: add your deployed domain.
5. Firestore Database: create a database.
6. Publish the rules from `firestore.rules`.

Copy `.env.example` to `.env.local` and fill in the Web app configuration values:
```bash
cp .env.example .env.local
```
Do not put service-account private keys in this frontend project. The Firebase web config is intended for client apps; Firestore Security Rules protect user data.

## 3. Run locally
```bash
npm run dev
```
Open the local URL printed by Vite.

## 4. Build for deployment
```bash
npm run build
npm run preview
```
Deploy the `dist` directory to Firebase Hosting, Netlify, Vercel, or another static host. Add the same `VITE_FIREBASE_*` environment variables in the hosting provider.

## Firestore data layout
```text
users/{uid}/tasks/{taskId}
```
Each task document contains title, description, date, time, priority, project, tags, completed, createdAt and updatedAt.

## Important
This is a starter project, not a preconfigured live Firebase app. You must add your own Firebase project configuration, enable providers, create Firestore and publish the rules before authentication and cloud sync work. Test the deployed rules and auth flows before using it with real data.
