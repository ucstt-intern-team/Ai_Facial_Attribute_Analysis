# SSRS daily report · 31 December 2026

## Task Completed

### Today Tasks

- **Create account** — Added required student details for major, academic year, roll number and gender. The form uses the same major and gender options as the Student Affairs invitation form. Added inline validation for usernames without whitespace, consecutive academic years and roll numbers that match the academic year.
- **Login** — Added a **Contact Student Affairs** link alongside the create-account option.
- **Contact Student Affairs** — Added a public form for name, email, reason and message. It opens a prefilled email draft when the contact address is configured.
- **Notifications** — Added **Sound on/off** and **Test sound** controls. The browser remembers the preference and plays a short tone for eligible foreground Firebase notifications.
- **Sign-out notifications** — Adjusted notification dispatch timing during sign-out and handled an expired-session response without showing the previous console error. Sign-out waits at most two seconds for the dispatch attempt.

## Understanding

ဒီနေ့ SSRS ရဲ့ Create account စာမျက်နှာမှာ Student Affairs က invite လုပ်တဲ့ form နဲ့ တူညီတဲ့ major နဲ့ gender ရွေးချယ်စရာတွေ ထည့်ခဲ့ပါတယ်။ Academic year နဲ့ roll number ပုံစံကို စစ်ဆေးပြီး username မှာ whitespace ပါရင် error ပြပေးပါတယ်။

Login စာမျက်နှာကနေ Student Affairs ကို ဆက်သွယ်နိုင်တဲ့ link နဲ့ email draft ဖွင့်ပေးတဲ့ form ကို ထည့်ခဲ့ပါတယ်။ Notifications မှာ sound ဖွင့်/ပိတ်နဲ့ test လုပ်နိုင်တဲ့ခလုတ်တွေ ထည့်ပြီး logout အချိန် notification ပို့ရာမှာ ဖြစ်ခဲ့တဲ့ error ကိုလည်း ပြင်ဆင်ခဲ့ပါတယ်။ Browser က အသံဖွင့်ခွင့်ပေးဖို့ user interaction လိုနိုင်ပါတယ်။

## Page screenshots

The screenshots below were captured from the local app on 31 December. They contain no submitted student details.

### Login

![Login page showing the Contact Student Affairs link](report-images/2026-12-31/login.jpg)

### Create account

![Create account page showing required student details](report-images/2026-12-31/create-account.jpg)

[Focused registration form image](report-images/2026-12-31/create-account-form.jpg)

### Contact Student Affairs

![Contact Student Affairs form](report-images/2026-12-31/contact-student-affairs.jpg)

The captured page shows the contact address is unconfigured in this local environment. Set `STUDENT_AFFAIRS_CONTACT_EMAIL` in `frontend/.env` to the intended address and restart the app. The form opens the user's email application and does not submit a ticket to a server.

### Notifications

![Illustration of notification sound controls](report-images/2026-12-31/notification-sound-illustration.png)

This is an **illustration**, not a live screenshot. The local browser was redirected to sign-in when opening the protected notification page. After signing in, open Notifications to see the controls. The custom tone applies to visible foreground notifications. Background notification sound depends on the browser and operating system.

## Verification

- `npx tsc --noEmit --incremental false` from `frontend` passed.
- `git diff --check` passed.
- The login, registration and contact pages rendered in the local browser. No account was created and no email or push notification was sent during screenshot capture.
- The authenticated Notifications page and real device delivery were not verified in this browser. The sound controls are shown as an illustration above.
