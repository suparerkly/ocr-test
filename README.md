# eKYC OCR Flow (Angular)

ต้นแบบเว็บ eKYC แบบ OCR: เลือก OCR หรือกรอกเอง → ตรวจสอบ → DOPA → สแกนใบหน้า → สมุดบัญชี → redirect กลับระบบต้นทาง
**ข้อมูลทั้งหมดเป็นข้อมูลจำลอง** ไม่มีการเรียก backend จริง และไม่ส่งภาพออกไปที่ใด

## เริ่มใช้งาน

```bash
npm install
npm start        # http://localhost:4200
npm run build    # production build → dist/ocr-ekyc
```

## โครงสร้าง

| ไฟล์ | หน้าที่ |
| --- | --- |
| `src/app/core/mock-data.ts` | ข้อมูลจำลองทั้งหมด: บุคคลตัวอย่าง 3 คน (บัตร, ค่าความมั่นใจ OCR, สมุดบัญชี), เส้นทาง, scenario, ข้อความรายการตรวจ |
| `src/app/core/mock-api.service.ts` | backend จำลอง: OCR บัตร, DOPA, ตรวจภาพบัตร, liveness, face match, OCR สมุดบัญชี, callback payload (มี latency จำลอง) |
| `src/app/core/kyc-store.service.ts` | state ของ flow ด้วย Angular signals + เก็บใน sessionStorage, log การ redirect |
| `src/app/core/format.ts` | ตรวจ checksum เลขบัตร, จัดรูปแบบ/ปิดบังเลขบัตร เลขหลังบัตร เลขบัญชี, วันที่ พ.ศ., validation |
| `src/app/screens/*` | หน้าจอแต่ละขั้น (method, ocr, info, review, card, face, bank, done, back) |
| `src/app/shared/ui.ts` | component ย่อย: app bar, กรอบกล้อง, checklist เคลื่อนไหว, ปุ่มอัปโหลด, ใบหน้าจำลอง |
| `src/app/layout/*` | โทรศัพท์จำลอง (แถบ URL) และแผงด้านขวา (เส้นทาง, scenario, log, callback JSON) |

## จำลองผลลัพธ์

เลือก scenario ในแผงด้านขวา: สำเร็จทุกขั้น, ภาพบัตรไม่ชัด, DOPA ข้อมูลไม่ตรง, Liveness ไม่ผ่าน, ใบหน้าไม่ตรงบัตร, อ่านสมุดบัญชีไม่ได้
บุคคลตัวอย่างจะสุ่มใหม่ทุกครั้งที่เริ่ม session — เพิ่ม/แก้ได้ที่ `MOCK_PEOPLE`
