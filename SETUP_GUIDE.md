# SRT Universal School – Final Setup & Admin Work Instructions

## 1. One-Time Supabase Setup (SQL Editor)
Open **Supabase Dashboard → SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and click **Run**.

This sets up:
- **Tables:** `school_config`, `enquiries`, `admission_applications` (RLS disabled, full `anon` + `authenticated` grants, sample rows included)
- **Storage Bucket:** `school-assets` (public read + full upload/update/delete access)
- **Realtime:** Enabled on all 3 tables for live Admin → Website sync
- **20-Day Auto-Cleanup:** `delete_expired_enquiries()` function + automatic cleanup on enquiry fetch

---

## 2. Supabase Google Sign-In & URL Configuration
1. Go to **Supabase Dashboard → Authentication → Providers → Google**, enable **Google**, and add your Google OAuth Client ID & Secret.
2. Go to **Supabase Dashboard → Authentication → URL Configuration** and set:
   - **Site URL:** `https://srtsathy-in.vercel.app`
   - **Redirect URLs:**
     - `https://srtsathy-in.vercel.app/**`
     - `http://localhost:3000/**`

---

## 3. Vercel Environment Variables & Keep-Alive
1. Go to **Vercel → Project Settings → Environment Variables** and add:
   - `VITE_SUPABASE_URL` = `https://ijfpbqhgjqlgcxuofygt.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = *(your Supabase `anon` public key)*
   - `GEMINI_API_KEY` = *(your Gemini API key, if used)*
2. Trigger a **Redeploy** in Vercel after saving environment variables.
3. In **GitHub → Repo Settings → Secrets and variables → Actions → Variables**, add:
   - `VERCEL_APP_URL` = `https://srtsathy-in.vercel.app`
   (Keeps the 5-minute `.github/workflows/keep-alive.yml` ping active.)

---

## 4. Daily Admin Workflow (`/#admin`)
- **Sign In:** Use **Continue with Google** or your Supabase Auth Email & Password.
- **Seed Images (First Time):** Click **Seed All to Supabase** in the top bar once to upload all default campus images to `school-assets/defaults/`.
- **Edit Any Section:** Click **Edit** on any section card, make your changes, and click **Save Changes** (or **Cancel**).
- **Upload / Optimize Images:** Use **Part 2 · Image Pipeline (WebP)** or any section's upload button — images are automatically validated, resized, converted to WebP, uploaded to Supabase Storage, and published live with cache refresh.
- **Manage Admissions & Export All Data:**
  - New submissions appear in **Pending Review** (`admission_applications`).
  - Click **Approve** or **Reject** to move them to **Approval History** or **Rejection History** in Supabase.
  - Click **All Data (Excel)** to download `SRT_School_All_Data.xls` (contains `school_config`, `admission_applications`, and `enquiries` in one Excel file) or **Database (.json)** for a full JSON backup.
  - Deleting any item or clicking **Delete All** removes it from the Supabase database immediately.
