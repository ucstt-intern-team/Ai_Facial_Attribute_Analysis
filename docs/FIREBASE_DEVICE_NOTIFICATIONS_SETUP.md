# FaceBridge Firebase device notifications setup

The Notifications page keeps its current Supabase in-app history. Firebase Cloud Messaging (FCM) adds browser/device alerts for those same saved notifications. Each signed-in user enables notifications separately on each browser/device.

## 1. Create a Firebase project and register the web app

1. Open the [Firebase Console](https://console.firebase.google.com/) and create or select a project.
2. In **Project settings → General → Your apps**, add a **Web app**. Give it a name such as `FaceBridge Web`.
3. Copy the web app values (`apiKey`, `authDomain`, `projectId`, `messagingSenderId`, and `appId`). These are the public web configuration values.
4. In **Project settings → Cloud Messaging → Web configuration**, create a **Web Push certificate key pair** and copy the public VAPID key. Firebase's web setup guide explains these values and the HTTPS requirement: [Get started with FCM for web](https://firebase.google.com/docs/cloud-messaging/web/get-started).
5. If Firebase asks, enable the **Firebase Cloud Messaging API** and **Firebase Installations API** for this Google Cloud project.

## 2. Create the server credential

1. In Firebase **Project settings → Service accounts**, select **Generate new private key** and download the JSON file.
2. Keep that JSON private. Do not put it in a `NEXT_PUBLIC_...` variable, commit it to Git, paste it in chat, or include it in client code.
3. Add the JSON contents as one line in `frontend/.env` under `FIREBASE_SERVICE_ACCOUNT_JSON`. The code also accepts escaped `\\n` sequences in the private key.

## 3. Add the environment values

Edit `frontend/.env` (the Next.js app reads its environment from the `frontend` folder) and add these entries, using values from your own Firebase project:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-web-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-web-app-id
NEXT_PUBLIC_FIREBASE_VAPID_KEY=your-public-vapid-key
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"your-project-id","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n","client_email":"...","client_id":"..."}
```

Use the actual downloaded service-account JSON for the last line. Do not use the example text as a credential. Restart the development server after changing environment variables.

## 4. Create the Supabase device table

1. Open your FaceBridge project in Supabase.
2. Go to **SQL Editor → New query**.
3. Copy and run [`backend/supabase/notification-devices.sql`](../backend/supabase/notification-devices.sql).

This table links a Firebase Installation ID (FID) to the signed-in Supabase user. Row-level access is blocked for browser roles; the authenticated Next.js server uses the existing service-role key.

## 5. Start the app and turn it on

From the repository root, run:

```powershell
npm run dev
```

Open `http://localhost:3000` or the app's HTTPS ngrok URL, sign in, and visit **Notifications**. Select **Enable device alerts** and allow the browser permission prompt. Firebase web push requires a secure context: localhost is allowed for development, and a public ngrok URL must use HTTPS. A plain `http://192.168...` address is not a secure context for service workers.

## 6. Try a notification

Trigger an existing FaceBridge event that writes an alert, such as a successful sign-in, face profile update, or admin workspace event. Leave the app open to see a foreground browser alert, then test again with the tab in the background. The saved alert should still appear in the in-app Notifications page either way.

Firebase background delivery runs in the root service worker at `/firebase-messaging-sw.js`; foreground delivery uses the active page listener. This follows Firebase's [web message receive guide](https://firebase.google.com/docs/cloud-messaging/web/receive-messages). The Next.js server sends notifications with the Firebase Admin SDK, as described in [Send messages with the Admin SDK](https://firebase.google.com/docs/cloud-messaging/send/admin-sdk).

## Notes

- The user must opt in per browser/device. The app does not request notification permission automatically.
- No Firebase database webhook is needed. FaceBridge sends an FCM request directly after saving each notification, so a changing ngrok URL does not need to be copied into a Firebase or Supabase webhook setting.
- Push cannot arrive if the browser has blocked notifications, the browser/device is offline, the FID was removed, or Firebase project credentials are incomplete. Use the app's **Turn off device alerts** control to unregister a browser.
- For a hosted deployment, set the same environment variables in the hosting provider's server environment and redeploy. Never expose the service-account JSON to the browser.
