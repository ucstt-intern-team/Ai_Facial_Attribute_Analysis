# FaceBridge အကောင့်အီးမေးလ်များကို Brevo SMTP ဖြင့်ပို့ခြင်း

FaceBridge သည် အကောင့်ဖွင့်ခြင်း၊ စကားဝှက်ဖြင့်ဝင်ရောက်ခြင်း၊ OTP ပြန်ပို့ခြင်းနှင့် User Registry ဖိတ်ကြားခြင်းတို့အတွက် Supabase Auth ကို အသုံးပြုသည်။ Supabase Auth က Brevo SMTP မှတစ်ဆင့် အီးမေးလ်ပို့သည်။ FaceBridge က Brevo API ကို တိုက်ရိုက်ခေါ်ခြင်း မရှိတော့ပါ။

## ၁။ Brevo SMTP အချက်အလက်

Brevo ရှိ **SMTP & API → SMTP** စာမျက်နှာမှ SMTP login နှင့် SMTP key ကိုယူပါ။ Sender အီးမေးလ်ကို Brevo တွင် အတည်ပြုထားပါ။ SMTP key နှင့် Brevo API key သည် သီးခြားသော key များဖြစ်သည်။

## ၂။ Supabase Custom SMTP

Supabase Dashboard တွင် **Authentication → Emails → SMTP Settings** ကိုဖွင့်ပြီး အောက်ပါအတိုင်းသတ်မှတ်ပါ။

| အကွက် | ထည့်ရမည့်တန်ဖိုး |
| --- | --- |
| Enable custom SMTP | ဖွင့်ထားရန် |
| Sender email | Brevo တွင် အတည်ပြုထားသော sender အီးမေးလ် |
| Sender name | `FaceBridge` |
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Username | Brevo SMTP login |
| Password | Brevo SMTP key |

Save changes ကိုနှိပ်ပါ။ SMTP password ကို `frontend/.env` ထဲ ထည့်ရန်မလိုပါ။ Supabase ထဲတွင် သိမ်းဆည်းထားသည်။

## ၃။ Supabase Email Templates

**Authentication → Emails → Templates** ထဲတွင် အောက်ပါ template များကို ပြင်ပါ။

**Confirm signup** template ထဲတွင် OTP အတွက် `{{ .Token }}` ကိုသုံးပါ။

```html
<h2>FaceBridge အကောင့်ဖွင့်ခြင်းကို အတည်ပြုပါ</h2>
<p>အကောင့်ဖွင့်ခြင်းကို ဆက်လုပ်ရန် ဤကုဒ်ကို FaceBridge ထဲတွင် ထည့်ပါ။</p>
<p style="font-size:32px;font-weight:700;letter-spacing:8px">{{ .Token }}</p>
```

**Magic link** template ထဲတွင်လည်း `{{ .Token }}` ကိုသုံးပါ။

```html
<h2>သင်၏ FaceBridge ဝင်ရောက်မှုကုဒ်</h2>
<p>ဆက်လုပ်ရန် ဤကုဒ်ကို FaceBridge ထဲတွင် ထည့်ပါ။</p>
<p style="font-size:32px;font-weight:700;letter-spacing:8px">{{ .Token }}</p>
```

**Invite user** template မှာ `{{ .ConfirmationURL }}` ကိုထားပါ။ ဖိတ်ကြားခံရသူက link ကိုဖွင့်ပြီး စကားဝှက်သတ်မှတ်မည်။

```html
<h2>FaceBridge သို့ ဖိတ်ကြားထားပါသည်</h2>
<p>ဖိတ်ကြားချက်ကို လက်ခံပြီး စကားဝှက်ဖန်တီးရန် အောက်ပါ link ကိုဖွင့်ပါ။</p>
<p><a href="{{ .ConfirmationURL }}">ဖိတ်ကြားချက်ကို လက်ခံရန်</a></p>
```

**Reset password** template မှာလည်း password ပြန်သတ်မှတ်ရန် `{{ .ConfirmationURL }}` ကိုထားပါ။

## ၄။ Auth URL နှင့် Email Confirmation

1. **Authentication → Sign In / Providers → Email** ထဲတွင် email confirmation ကိုဖွင့်ပါ။
2. **Authentication → URL Configuration** ထဲတွင် `http://localhost:3000/**` နှင့် `https://utmost-purchase-aviation.ngrok-free.dev/**` ကို redirect allow list ထဲ ထည့်ပါ။
3. `frontend/.env` ထဲမှ `APP_BASE_URL` ကို ဖိတ်ကြားစာ link ဖွင့်စေချင်သော host အဖြစ်ထားပါ။ အခြားစက်များမှဖွင့်ရန် ngrok URL ကို သုံးပါ။
4. `frontend/.env` ပြောင်းပြီးလျှင် Next.js server ကို ပြန်စပါ။

## ၅။ လက်ရှိ Flow

| အသုံးပြုမှု | လုပ်ဆောင်ပုံ |
| --- | --- |
| အကောင့်အသစ် | Supabase `signUp` → Confirm signup OTP အီးမေးလ် → code အတည်ပြု → Face Enrollment သို့မဟုတ် Skip → Dashboard |
| စကားဝှက်ဖြင့်ဝင်ခြင်း | Server က စကားဝှက်စစ် → Supabase `signInWithOtp` → Magic link OTP template မှ code → Dashboard |
| မျက်နှာဖြင့်ဝင်ခြင်း | မျက်နှာစစ်ဆေးမှုအောင်မြင် → Supabase Auth OTP အီးမေးလ် → code အတည်ပြု → Dashboard |
| Admin ဖိတ်ကြားခြင်း | Supabase `inviteUserByEmail` → Invite user template link → စကားဝှက်သတ်မှတ် |
| စကားဝှက်မေ့ခြင်း | Supabase `resetPasswordForEmail` → Reset password template link |

OTP ကို Supabase Auth က ဖန်တီးပြီး အတည်ပြုသည်။ ထို့ကြောင့် `auth_email_otp_challenges` ဇယားအတွက် ယခင် purpose constraint error ကို app flow က မသုံးတော့ပါ။ ဇယားရှိပြီးသားဆိုလျှင် အလိုအလျောက် မဖျက်ပါ။

## ၆။ Environment ပြင်ဆင်ရန်

`frontend/.env` မှ `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` တို့ကို auth mail ပို့ရန်အတွက် မလိုတော့ပါ။ Supabase SMTP setting က sender နှင့် mail transport ကို ကိုင်တွယ်သည်။ `AUTH_OTP_SECRET` ကို FaceBridge ၏ OTP ပြီးဆုံးမှု cookie ကို sign လုပ်ရန် ဆက်သုံးသည်။
