/**
 * โดเมนที่อนุญาตให้ redirect กลับ (กัน open redirect)
 * รองรับ wildcard เช่น '*.example.com'
 * ถ้าเป็น [] = อนุญาตทุกโดเมนที่เป็น https (ใช้ทดสอบเท่านั้น) — ก่อนใช้งานจริงให้ใส่เฉพาะโดเมนของระบบต้นทาง
 */
export const ALLOWED_RETURN_DOMAINS: string[] = [];
