# SSRS Firebase Device Notifications
# SSRS Firebase စက်ပစ္စည်း Notification တပ်ဆင်နည်း

This guide explains how to connect Firebase Cloud Messaging (FCM) to SSRS from the beginning, configure the credentials, enable device notifications, and check common errors. The Myanmar guide follows the English guide below.

ဤလမ်းညွှန်တွင် Firebase Cloud Messaging (FCM) ကို SSRS နှင့် အစမှအဆုံး ချိတ်ဆက်ပုံ၊ credential များထည့်ပုံ၊ စက်ပစ္စည်း notification ဖွင့်ပုံနှင့် ဖြစ်တတ်သော error များစစ်ဆေးပုံကို ရှင်းပြထားသည်။ အောက်တွင် အင်္ဂလိပ်လမ်းညွှန်ပြီးနောက် မြန်မာဘာသာလမ်းညွှန်ကို ဖတ်နိုင်သည်။

---

## English guide

### What this feature does

- Supabase continues to store SSRS notification history.
- Firebase Cloud Messaging delivers a browser or device alert for a saved notification.
- Each user must enable alerts separately on each browser or device.
- SSRS sends push requests from its Next.js server using the Firebase Admin SDK. Choose **Node.js** in the Firebase Admin SDK page; the Python face-recognition service does not send these notifications.
- This is web push. It is separate from Brevo and Supabase SMTP, which send OTP, reset, and invitation emails.

### Before you start

- You need access to the Firebase project and Supabase project used by SSRS.
- The Next.js app uses `frontend/.env`. Keep the Firebase service-account JSON in that file only as a server variable. Never commit it or send it to anyone.
- The browser must open SSRS at `http://localhost:3000` or an HTTPS URL. A plain `http://192.168...` LAN address cannot run the required service worker.
- Background FCM can show a notification while the tab is closed if the device is online, the site permission is allowed, and the browser's background service worker can run. A force-stopped browser, OS battery restrictions, or an offline device can delay or prevent delivery. On Android, use Chrome's **Add to Home screen** option for more dependable background use.
- Localhost and ngrok are different origins. SSRS sends each event only to devices enabled on the same origin, so a localhost action will not also alert the ngrok registration.

### 1. Create or select a Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Create a project or select the Firebase project you will use for SSRS.
3. Keep the Firebase project ID in mind. The Web app configuration and service-account JSON must belong to this same project.

### 2. Register the SSRS Web app

1. Open **Project settings → General → Your apps**.
2. Select **Add app**, then select the Web `</>` icon.
3. Give the app a name such as `SSRS Web` and register it.
4. Copy these values from the Web app configuration:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `messagingSenderId`
   - `appId`

These Web configuration values are used by the browser. They are not the service-account private key.

### 3. Create the Web Push VAPID key

1. Open **Project settings → Cloud Messaging**.
2. Find **Web configuration → Web Push certificates**.
3. Select **Generate key pair** and copy the public key.
4. If Firebase asks, enable the Firebase Cloud Messaging and Firebase Installations APIs for the project.

The public key goes into `NEXT_PUBLIC_FIREBASE_VAPID_KEY`. It must come from the same Firebase project as the Web app and service account. See [Firebase Web setup](https://firebase.google.com/docs/cloud-messaging/web/get-started).

### 4. Download a Firebase service-account key

1. Open **Project settings → Service accounts**.
2. The Admin SDK code sample may offer Node.js, Python, Java, or Go. Select **Node.js** because SSRS sends push notifications from its Next.js server.
3. Select **Generate new private key** and download the JSON file. Keep it outside the project folder, for example in `Downloads`.
4. Do not add this JSON file to Git, do not put it in an `env.example` file, and do not use a `NEXT_PUBLIC_` variable for it. It contains a private credential.

### 5. Put the Firebase configuration in `frontend/.env`

From the repository root `D:\AI-Face-deepfaces`, open the correct file:

```powershell
notepad .\frontend\.env
```

Do not use a doubled slash or a trailing slash. Keep the existing Supabase values. Add the following Firebase values on separate lines, replacing each example with values from your own Firebase project:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-web-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-web-app-id
NEXT_PUBLIC_FIREBASE_VAPID_KEY=your-public-vapid-key
FIREBASE_SERVICE_ACCOUNT_JSON=
```

The final variable must contain the **complete service-account JSON on one physical line**. Do not paste the formatted, multi-line JSON directly into `.env`. If it is split across lines, Next.js may read only the opening `{` and the push API will return a 502 error.

To compact the downloaded JSON and copy the complete environment line to the clipboard, update the path below to the actual downloaded filename and run these commands in PowerShell:

```powershell
$serviceAccountPath = "C:\Users\User\Downloads\your-service-account-file.json"
$serviceAccountJson = Get-Content -LiteralPath $serviceAccountPath -Raw | ConvertFrom-Json | ConvertTo-Json -Compress
Set-Clipboard -Value "FIREBASE_SERVICE_ACCOUNT_JSON=$serviceAccountJson"
```

Return to Notepad, go to the end of `frontend/.env`, create a new line, and press `Ctrl + V`. The pasted line should start with `FIREBASE_SERVICE_ACCOUNT_JSON={` and continue all the way to the final `}` without pressing Enter inside it. Save with `Ctrl + S`.

The `NEXT_PUBLIC_...` values are browser configuration. `FIREBASE_SERVICE_ACCOUNT_JSON` is server-only. Never paste the service-account line into chat or GitHub. If you want to replace the clipboard content after saving, use `Set-Clipboard -Value " "`; Windows PowerShell may reject `Set-Clipboard -Value ""` as a null value.

### 6. Create the Supabase device table

For an existing Supabase project, run the current SSRS migration (it includes the notification category and origin changes as well as the safe private-media bucket cleanup):

1. Open the SSRS project in Supabase.
2. Go to **SQL Editor → New query**.
3. Open [`backend/supabase/ssrs-notifications-private-media.sql`](../backend/supabase/ssrs-notifications-private-media.sql), copy all of its SQL, paste it into the SQL Editor, and select **Run**.
4. Confirm the query succeeds.

The main [`backend/supabase/setup.sql`](../backend/supabase/setup.sql) also includes this table for a fresh database setup. The table privately maps Firebase Installation IDs to SSRS users and their browser origin; browser clients do not get direct access to it. After migration, enable alerts once on each origin you use (localhost and ngrok).

### 7. Restart the app

Next.js reads environment values when it starts. After saving `frontend/.env`, stop the running development server with `Ctrl + C`. From the repository root, start it again:

```powershell
npm run dev
```

If Firebase values are configured, opening `http://localhost:3000/firebase-messaging-sw.js` should return JavaScript. If it says the Firebase client configuration is missing, check the six `NEXT_PUBLIC_FIREBASE_...` lines and restart Next.js again.

### 8. Enable notifications in SSRS

1. Open SSRS at `http://localhost:3000` or its HTTPS ngrok URL and sign in.
2. Go to **Notifications**.
3. Select **Enable device alerts**.
4. When the browser asks, choose **Allow**.
5. Trigger an event that creates a SSRS notification, such as a sign-in or face-profile update.
6. Test once with SSRS open and again with the tab in the background. The notification history remains in the SSRS Notifications page.

If the ngrok URL changes, the new URL is a different site origin; enable notifications again on that address if needed. Push delivery also depends on the browser/device allowing notifications and being able to connect to the internet.

### Troubleshooting

| What you see | What to check |
| --- | --- |
| “Add Firebase web settings” | Check all six `NEXT_PUBLIC_FIREBASE_...` values in `frontend/.env`, then restart Next.js. |
| “Could not deliver this device notification. Check Firebase server setup.” | Check that `FIREBASE_SERVICE_ACCOUNT_JSON` is valid JSON on one line, has `project_id`, `client_email`, and `private_key`, and belongs to the same project as the Web app. Restart Next.js. Read the server terminal error for the exact provider problem. |
| Device registration fails or the browser never asks permission | Check the VAPID key, Firebase Cloud Messaging/Installations API, HTTPS or localhost, and the browser's site notification permission. |
| API reports the device table is missing | Run `backend/supabase/ssrs-notifications-private-media.sql` in the Supabase SQL Editor. |
| Notification appears in SSRS but not on the device | Confirm that **Turn off device alerts** is shown (meaning this browser is enabled), that notifications are allowed by the browser/OS, and that the device is online. |

Do not share your `.env` contents or service-account JSON when asking for help. Share only the error text from the Next.js terminal, with credentials removed.

---

## မြန်မာဘာသာ လမ်းညွှန်

### ဒီလုပ်ဆောင်ချက်က ဘာလုပ်ပေးသလဲ

- Supabase က SSRS notification မှတ်တမ်းတွေကို ဆက်လက်သိမ်းဆည်းပေးသည်။
- Firebase Cloud Messaging (FCM) က သိမ်းပြီးသား notification အတွက် browser သို့မဟုတ် device ပေါ်မှာ alert ပြပေးသည်။
- အသုံးပြုသူတစ်ဦးချင်းစီသည် browser/device တစ်ခုစီမှာ notification ကို သီးခြားဖွင့်ပေးရသည်။
- Push notification ပို့ခြင်းကို SSRS ၏ Next.js server က Firebase Admin SDK ဖြင့်လုပ်သည်။ ထို့ကြောင့် Firebase Admin SDK စာမျက်နှာတွင် **Node.js** ကိုရွေးပါ။ Python face-recognition service က ဒီ notification ကို ပို့တာမဟုတ်ပါ။
- ဒီ Web push လုပ်ဆောင်ချက်သည် Brevo/Supabase SMTP နှင့် မတူပါ။ OTP၊ password reset နှင့် invitation email များကို SMTP က ဆက်လက်ပို့ပေးသည်။

### မစခင် သိထားရန်

- SSRS သုံးနေသော Firebase Project နှင့် Supabase Project ကို ဝင်ရောက်ခွင့်ရှိရမည်။
- Next.js app က `frontend/.env` ဖိုင်မှ environment တန်ဖိုးများကို ဖတ်သည်။ Firebase service-account JSON ကို server-only variable ထဲတွင်သာထားပါ။ Git ထဲမတင်ပါနှင့်၊ အခြားသူထံမပို့ပါနှင့်။
- Browser မှ SSRS ကို `http://localhost:3000` သို့မဟုတ် HTTPS လိပ်စာဖြင့်ဖွင့်ပါ။ `http://192.168...` ကဲ့သို့ HTTP LAN လိပ်စာတွင် လိုအပ်သော service worker မလုပ်နိုင်ပါ။
- Tab ပိတ်ထားသည့်အခါတွင်လည်း စက်က online ဖြစ်ပြီး site notification ကို Allow လုပ်ထားကာ browser service worker ကို background မှာ run ခွင့်ရှိလျှင် FCM က notification ပြနိုင်သည်။ Browser ကို force-stop လုပ်ထားခြင်း၊ OS battery restriction နှင့် internet မရှိခြင်းတို့ကြောင့် notification နောက်ကျနိုင်သည် သို့မဟုတ် မရောက်နိုင်ပါ။ Android မှ Chrome menu → **Add to Home screen** ဖြင့် SSRS ကို install လုပ်ထားလျှင် background notification ပိုယုံကြည်စိတ်ချရသည်။
- Localhost နှင့် ngrok တို့သည် origin မတူပါ။ SSRS သည် လုပ်ဆောင်ချက်ဖြစ်ပေါ်သော origin တွင်ဖွင့်ထားသည့် device များကိုသာ notification ပို့သောကြောင့် localhost မှလုပ်သည့်အရာက ngrok device ကို ထပ်မံမနှောင့်ယှက်ပါ။

### ၁။ Firebase Project ဖန်တီးပါ သို့မဟုတ် ရွေးပါ

1. [Firebase Console](https://console.firebase.google.com/) ကိုဖွင့်ပါ။
2. Project အသစ်ဖန်တီးပါ သို့မဟုတ် SSRS အတွက်သုံးမည့် Firebase Project ကိုရွေးပါ။
3. Project ID ကို မှတ်ထားပါ။ Web app configuration၊ VAPID key နှင့် service-account JSON တို့အားလုံးသည် **Project တစ်ခုတည်း** မှဖြစ်ရမည်။

### ၂။ SSRS Web app ထည့်ပါ

1. **Project settings → General → Your apps** သို့သွားပါ။
2. **Add app** ကိုနှိပ်ပြီး Web `</>` icon ကိုရွေးပါ။
3. ဥပမာ `SSRS Web` ဟုအမည်ပေးပြီး register လုပ်ပါ။
4. Web app configuration ထဲမှ အောက်ပါတန်ဖိုးများကို ကူးယူထားပါ။
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `messagingSenderId`
   - `appId`

ဤ Web configuration တန်ဖိုးများကို browser အသုံးပြုသည်။ ၎င်းတို့သည် service-account private key မဟုတ်ပါ။

### ၃။ Web Push VAPID key ဖန်တီးပါ

1. **Project settings → Cloud Messaging** ကိုဖွင့်ပါ။
2. **Web configuration → Web Push certificates** အပိုင်းကိုရှာပါ။
3. **Generate key pair** ကိုနှိပ်ပြီး public key ကိုကူးပါ။
4. Firebase က Firebase Cloud Messaging API သို့မဟုတ် Firebase Installations API ကို enable လုပ်ခိုင်းပါက enable လုပ်ပါ။

Public key ကို `NEXT_PUBLIC_FIREBASE_VAPID_KEY` ထဲထည့်ရမည်။ ဒီ key သည် Web app နှင့် service account တို့သုံးသော Firebase Project တစ်ခုတည်းမှဖြစ်ရမည်။ အသေးစိတ်ကို [Firebase Web setup](https://firebase.google.com/docs/cloud-messaging/web/get-started) တွင်ကြည့်နိုင်သည်။

### ၄။ Firebase service-account JSON key ကို download လုပ်ပါ

1. **Project settings → Service accounts** ကိုဖွင့်ပါ။
2. Firebase Admin SDK code sample တွင် Node.js၊ Python၊ Java၊ Go ရွေးစရာများပြနိုင်သည်။ SSRS notification ပို့ခြင်းက Next.js server မှလုပ်သောကြောင့် **Node.js** ကိုရွေးပါ။
3. **Generate new private key** ကိုနှိပ်ပြီး JSON ဖိုင်ကို download လုပ်ပါ။ ဥပမာ `Downloads` ထဲမှာထားပါ—Project folder ထဲမထားပါနှင့်။
4. JSON ဖိုင်ကို Git ထဲမတင်ပါနှင့်၊ `env.example` ထဲမထည့်ပါနှင့်၊ `NEXT_PUBLIC_` variable ထဲလည်း မထည့်ပါနှင့်။ ထိုဖိုင်ထဲတွင် လျှို့ဝှက် server credential ပါသည်။

### ၅။ Firebase တန်ဖိုးများကို `frontend/.env` ထဲထည့်ပါ

Project root `D:\AI-Face-deepfaces` မှ PowerShell ကိုသုံးပြီး မှန်ကန်သောဖိုင်ကိုဖွင့်ပါ။

```powershell
notepad .\frontend\.env
```

လမ်းကြောင်းအလယ်မှာ `\\` နှစ်ထပ်မရေးပါနှင့်။ အဆုံးမှာ `\` ထပ်မထည့်ပါနှင့်။ ရှိပြီးသား Supabase တန်ဖိုးများကိုမဖျက်ဘဲ Firebase အတွက် အောက်ပါလိုင်းများကို သီးခြားထည့်ပါ။ နမူနာတန်ဖိုးများကို မိမိ Firebase Project မှရသောတန်ဖိုးများဖြင့် အစားထိုးပါ။

```env
NEXT_PUBLIC_FIREBASE_API_KEY=Firebase_Web_app_apiKey
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-web-app-id
NEXT_PUBLIC_FIREBASE_VAPID_KEY=your-public-vapid-key
FIREBASE_SERVICE_ACCOUNT_JSON=
```

နောက်ဆုံး variable ထဲတွင် service-account JSON **အပြည့်အစုံကို တကယ့်လိုင်းတစ်ကြောင်းတည်း** ထည့်ရမည်။ လိုင်းများစွာခွဲထားသော JSON ကို `.env` ထဲ တိုက်ရိုက် paste မလုပ်ပါနှင့်။ လိုင်းများစွာဖြစ်နေလျှင် Next.js က အဖွင့် `{` တစ်ခုတည်းကိုသာ ဖတ်နိုင်ပြီး push API က 502 ပြန်ပေးနိုင်သည်။

Download လုပ်ထားသော JSON ဖိုင်ကို တစ်ကြောင်းတည်းဖြစ်အောင်ပြင်ပြီး clipboard ထဲကူးရန် အောက်ပါ PowerShell command များကိုသုံးပါ။ ပထမလိုင်းတွင် ဖိုင်နာမည်ကို ကိုယ့်ဖိုင်အမည်ဖြင့် အစားထိုးပါ။

```powershell
$serviceAccountPath = "C:\Users\User\Downloads\your-service-account-file.json"
$serviceAccountJson = Get-Content -LiteralPath $serviceAccountPath -Raw | ConvertFrom-Json | ConvertTo-Json -Compress
Set-Clipboard -Value "FIREBASE_SERVICE_ACCOUNT_JSON=$serviceAccountJson"
```

ပြီးလျှင် Notepad ပြန်သွားပါ။ `frontend/.env` ဖိုင်၏အဆုံးကိုသွားပြီး လိုင်းအသစ်လုပ်ကာ `Ctrl + V` နှိပ်ပါ။ Paste လုပ်လာသောလိုင်းသည် `FIREBASE_SERVICE_ACCOUNT_JSON={` ဖြင့်စပြီး နောက်ဆုံး `}` အထိ **တကယ့်လိုင်းတစ်လိုင်းတည်း** ဖြစ်ရမည်။ JSON အလယ်တွင် `Enter` မနှိပ်ပါနှင့်။ `Ctrl + S` နှိပ်ပြီးသိမ်းပါ။

`NEXT_PUBLIC_...` တန်ဖိုးများသည် browser configuration ဖြစ်သည်။ `FIREBASE_SERVICE_ACCOUNT_JSON` သည် server-only ဖြစ်သည်။ Service-account လိုင်းကို chat သို့မဟုတ် GitHub ထဲ မပို့ပါနှင့်။ သိမ်းပြီးနောက် clipboard ထဲကအကြောင်းအရာကို အစားထိုးရှင်းလိုပါက `Set-Clipboard -Value " "` ကိုသုံးပါ။ Windows PowerShell သည် `Set-Clipboard -Value ""` အလွတ်တန်ဖိုးကို null ဟုသတ်မှတ်ပြီး error ပြနိုင်သည်။

### ၆။ Supabase device table ဖန်တီးပါ

ရှိပြီးသား Supabase Project အတွက် notification category၊ localhost/ngrok origin ခွဲခြားမှုနှင့် အလွတ်ဖြစ်မှသာ old media bucket ဖယ်ရှားပေးသော migration ကို run လုပ်ပါ။

1. Supabase Dashboard မှ SSRS Project ကိုဖွင့်ပါ။
2. **SQL Editor → New query** ကိုရွေးပါ။
3. [`backend/supabase/ssrs-notifications-private-media.sql`](../backend/supabase/ssrs-notifications-private-media.sql) ဖိုင်ကိုဖွင့်ပြီး SQL အားလုံးကိုကူးပါ။ SQL Editor ထဲ paste လုပ်ပြီး **Run** ကိုနှိပ်ပါ။
4. SQL အောင်မြင်ကြောင်း ရလဒ်ကိုစစ်ပါ။

Database အသစ်တည်ဆောက်ရာတွင် [`backend/supabase/setup.sql`](../backend/supabase/setup.sql) ထဲမှာလည်း ဒီ table ပါဝင်သည်။ ဒီ table က Firebase Installation ID ကို SSRS user နှင့် browser origin အလိုက် သီးသန့်ချိတ်ဆက်သိမ်းဆည်းပေးပြီး browser client ကို တိုက်ရိုက်ဝင်ခွင့်မပေးထားပါ။ Migration ပြီးလျှင် localhost နှင့် ngrok တစ်ခုစီမှာ signed-in ဖြစ်ပြီး device alerts ကို တစ်ကြိမ်စီဖွင့်ပါ။

### ၇။ App ကို restart လုပ်ပါ

Next.js သည် server စတင်ချိန်တွင် environment တန်ဖိုးများကို ဖတ်သည်။ `frontend/.env` သိမ်းပြီးနောက် လက်ရှိ development server terminal မှာ `Ctrl + C` နှိပ်ပြီးပိတ်ပါ။ Project root မှ ပြန်စတင်ပါ။

```powershell
npm run dev
```

Firebase config ထည့်ပြီးသားဆိုရင် browser မှာ `http://localhost:3000/firebase-messaging-sw.js` ကိုဖွင့်သောအခါ JavaScript ပြရမည်။ Firebase client configuration မရှိကြောင်းပြပါက `NEXT_PUBLIC_FIREBASE_...` လိုင်းခြောက်လိုင်းကိုစစ်ပြီး Next.js ကိုပြန်စတင်ပါ။

### ၈။ SSRS မှာ notification ဖွင့်ပြီး စမ်းသပ်ပါ

1. SSRS ကို `http://localhost:3000` သို့မဟုတ် HTTPS ngrok URL မှဖွင့်ပြီး sign in လုပ်ပါ။
2. **Notifications** စာမျက်နှာကိုသွားပါ။
3. **Enable device alerts** ကိုနှိပ်ပါ။
4. Browser က permission တောင်းလာပါက **Allow** ကိုရွေးပါ။
5. Sign in လုပ်ခြင်း သို့မဟုတ် face profile ပြောင်းခြင်းကဲ့သို့ SSRS notification ဖန်တီးပေးသောလုပ်ဆောင်ချက်ကို စမ်းပါ။
6. App ကိုဖွင့်ထားချိန်တစ်ကြိမ်၊ tab ကို background ထားချိန်တစ်ကြိမ် စမ်းပါ။ Notification မှတ်တမ်းကို SSRS Notifications စာမျက်နှာတွင် ဆက်ကြည့်နိုင်သည်။

Ngrok URL ပြောင်းသွားလျှင် site origin အသစ်ဖြစ်သွားသောကြောင့် လိပ်စာအသစ်မှာ notification ကိုပြန်ဖွင့်ရနိုင်သည်။ Browser/OS က notification ကိုခွင့်ပြုထားခြင်းနှင့် device အင်တာနက်ချိတ်ဆက်ထားခြင်းလည်း လိုအပ်သည်။

### ဖြစ်တတ်သောပြဿနာများ စစ်ဆေးနည်း

| ပြဿနာ | စစ်ဆေးရန် |
| --- | --- |
| “Add Firebase web settings” ပြသည် | `frontend/.env` ထဲက `NEXT_PUBLIC_FIREBASE_...` လိုင်းခြောက်လိုင်းကိုစစ်ပြီး Next.js ကို restart လုပ်ပါ။ |
| “Could not deliver this device notification. Check Firebase server setup.” ပြသည် | `FIREBASE_SERVICE_ACCOUNT_JSON` သည် JSON အပြည့်အစုံဖြစ်ပြီး တကယ့်လိုင်းတစ်လိုင်းတည်းရှိကြောင်း စစ်ပါ။ `project_id`, `client_email`, `private_key` ပါရမည်။ Web app သုံးသော Firebase Project နှင့် project တူရမည်။ Next.js ကို restart လုပ်ပြီး terminal error ကိုစစ်ပါ။ |
| Device register မဖြစ် သို့မဟုတ် permission မမေး | VAPID key၊ Firebase Cloud Messaging/Installations API၊ HTTPS သို့မဟုတ် localhost အသုံးပြုမှုနှင့် browser site permission ကိုစစ်ပါ။ |
| Device table မရှိကြောင်း API ကပြသည် | `backend/supabase/ssrs-notifications-private-media.sql` ကို Supabase SQL Editor မှ Run လုပ်ပါ။ |
| SSRS ထဲ notification ရှိပေမယ့် device မှာမပေါ် | **Turn off device alerts** ဆိုတဲ့ခလုတ်ပေါ်နေလျှင် ဒီ browser မှာဖွင့်ပြီးသားဖြစ်သည်။ Browser/OS permission နှင့် device internet ကိုစစ်ပါ။ |

အကူအညီတောင်းရာတွင် `.env` အကြောင်းအရာ သို့မဟုတ် service-account JSON ကို မပေးပါနှင့်။ Credential မပါသော Next.js terminal error စာသားကိုသာ ပေးပါ။

---

## Official Firebase references / Firebase တရားဝင်လမ်းညွှန်များ

- [Get started with FCM for web](https://firebase.google.com/docs/cloud-messaging/web/get-started)
- [Receive messages in a web app](https://firebase.google.com/docs/cloud-messaging/web/receive-messages)
- [Send messages with the Firebase Admin SDK](https://firebase.google.com/docs/cloud-messaging/send/admin-sdk)
