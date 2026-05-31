# Born to Bee — ระบบที่ปรึกษาการตัดสินใจ

## โครงสร้างไฟล์
```
btb-session/
├── public/
│   └── index.html
├── src/
│   ├── App.jsx     ← ระบบทั้งหมดอยู่ที่นี่
│   └── index.js
├── package.json
└── README.md
```

## วิธี Deploy ขึ้น Vercel

1. อัพโหลดโฟลเดอร์ทั้งหมดขึ้น GitHub
2. เชื่อม GitHub กับ Vercel (vercel.com)
3. กด Deploy
4. ผูก subdomain: system.born-to-bee.com

## รหัส Admin
รหัสผ่าน Admin Dashboard: **bee2024**
(แนะนำให้เปลี่ยนใน App.jsx บรรทัด ADMIN_CODE)

## หมายเหตุ
- ระบบใช้ window.storage สำหรับเก็บข้อมูล (cross-device)
- ลูกค้า login ได้ครั้งเดียวต่อรหัส (Single-use Lock)
- บีสร้างรหัสลูกค้าใหม่ได้จาก Admin Dashboard
