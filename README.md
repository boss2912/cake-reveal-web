# Crimson Velvet Cake

เว็บ 2 หน้า (Static Web) สร้างด้วย **Vite + Three.js (`0.162.0`) + Web Audio API** รองรับทั้ง Desktop และ iOS 11–18

## การรันในเครื่อง

```bash
npm install
npm run dev       # เปิดบนเครื่อง (http://localhost:5173)
npm run dev:host  # เปิดให้มือถือใน Wi-Fi เดียวกันเข้าทดสอบได้
npm run build     # สร้างไฟล์ static สำหรับขึ้นเว็บจริงในโฟลเดอร์ dist/
```

## การนำขึ้นเว็บฟรี (ไม่เสียค่าใช้จ่าย)

โปรเจกต์นี้เป็น Static Web 100% ตั้งค่า `base: './'` และ `dist` build พร้อมนำขึ้นโฮสต์ฟรีได้ทันทีโดยไม่ต้องใช้บัตรเครดิต:

1. **Cloudflare Pages** (ฟรี, ไม่จำกัดแบนด์วิดท์)
   - เข้า `dash.cloudflare.com` → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → เลือก repo `cake-reveal-web`
   - ตั้งค่า Build command: `npm run build` · Build output directory: `dist`
2. **Vercel** (ฟรีสำหรับเว็บส่วนตัว)
   - เข้า `vercel.com` → **Add New Project** → เลือก repo `cake-reveal-web` (Vercel จับ Vite ให้อัตโนมัติ) → กด **Deploy**
3. **GitHub Pages** (ฟรีใน GitHub โดยตรง)
   - สามารถ deploy โฟลเดอร์ `dist/` ขึ้น branch `gh-pages` หรือใช้ GitHub Actions workflow แล้วเปิด **Settings → Pages** ได้ทันที
