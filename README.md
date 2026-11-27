# eKYC ยืนยันตัวตนออนไลน์ (Angular)

เว็บยืนยันตัวตนแบบ OCR: หน้าแรก → เลือก OCR หรือกรอกเอง → ตรวจข้อมูล → ยืนยันกับ DOPA → สแกนใบหน้า → บัญชีธนาคาร → ผลลัพธ์
ใช้กล้องจริงของอุปกรณ์ (getUserMedia) หรืออัปโหลดรูปจากเครื่องได้ ส่วน **ผลจาก backend ทั้งหมดเป็นข้อมูลจำลอง**

## เริ่มใช้งาน

```bash
npm install
npm start        # http://localhost:4200
npm run build    # production build → dist/ocr-ekyc
```

> กล้องใช้ได้เฉพาะบน `localhost` หรือ HTTPS และต้องอนุญาตสิทธิ์กล้องในเบราว์เซอร์

## Deploy (GitHub Pages)

ทุกครั้งที่ push ขึ้น `main` workflow `.github/workflows/deploy.yml` จะ build ด้วย `--base-href /<repo>/`
แล้ว deploy ไปที่ `https://<user>.github.io/<repo>/` (คัดลอก `index.html` เป็น `404.html` เพื่อให้รีเฟรชหน้า `/verify/*` ได้)

ตั้งค่าครั้งแรก: repo → Settings → Pages → Source: **GitHub Actions**

## หน้าเว็บ (URL)

| URL | หน้า |
| --- | --- |
| `/` | หน้าแรก: สิ่งที่ต้องเตรียม, เริ่ม / ทำต่อ |
| `/verify/method` | เลือกวิธี: ถ่ายรูปบัตร (OCR) หรือกรอกเอง |
| `/verify/ocr` | ถ่ายรูปบัตรด้วยกล้อง → อ่านข้อมูล (จำลอง) |
| `/verify/info` | ตรวจ/แก้ไข หรือกรอกข้อมูลบัตร (checksum, วันที่, Laser ID) |
| `/verify/review` | ยืนยันข้อมูล → ตรวจกับ DOPA (จำลอง) |
| `/verify/card` | (เฉพาะกรอกเอง) ถ่ายรูปบัตรเพื่อเทียบข้อมูล |
| `/verify/face` | สแกนใบหน้าด้วยกล้องหน้า + liveness + face match (จำลอง) |
| `/verify/bank` | แนบสมุดบัญชี (ไม่บังคับ) |
| `/verify/done`, `/result` | สรุปผล / ผลลัพธ์สุดท้าย |

แต่ละหน้ามี route guard — เข้าข้ามขั้นไม่ได้ ระบบจะพากลับไปขั้นล่าสุดที่ทำได้

## โหมดนักพัฒนา

เปิด `/?debug=1` (ปิดด้วย `/?debug=0`) จะมีปุ่ม **Dev** มุมขวาล่าง:
เลือกผลจำลอง (สำเร็จ / ภาพไม่ชัด / DOPA ไม่ตรง / liveness ไม่ผ่าน / ใบหน้าไม่ตรง / อ่านสมุดไม่ได้), ดูบันทึกเหตุการณ์, callback payload
และมีปุ่ม "ใช้ภาพตัวอย่าง (dev)" / "เติมข้อมูลตัวอย่าง (dev)" สำหรับทดสอบโดยไม่ต้องใช้กล้อง

## โครงสร้าง

| ไฟล์ | หน้าที่ |
| --- | --- |
| `src/app/core/mock-data.ts` | ข้อมูลจำลอง: บุคคลตัวอย่าง 3 คน (บัตร, ค่าความมั่นใจ OCR, สมุดบัญชี), ขั้นตอน, scenario |
| `src/app/core/mock-api.service.ts` | backend จำลอง: OCR, DOPA, ตรวจภาพบัตร, liveness, face match, OCR สมุดบัญชี, callback — เปลี่ยนไฟล์นี้เพื่อต่อ API จริง |
| `src/app/core/kyc-store.service.ts` | state ของ flow (signals + sessionStorage) และการนำทาง |
| `src/app/app.routes.ts` | routes + guards |
| `src/app/shared/camera.ts` | กล้องจริง + กรอบนำสายตา + อัปโหลดสำรอง |
| `src/app/screens/*` | หน้าแต่ละขั้น |
| `src/app/layout/debug-panel.ts` | เครื่องมือนักพัฒนา |
| `src/styles.css`, `src/layout.css` | สไตล์ส่วนประกอบ / layout เว็บ (responsive) |
