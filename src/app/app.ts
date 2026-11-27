import { Component } from '@angular/core';
import { Phone } from './layout/phone';
import { FlowPanel } from './layout/flow-panel';

@Component({
  selector: 'app-root',
  imports: [Phone, FlowPanel],
  template: `<header class="top">
      <h1>เลือก OCR หรือกรอกเอง → ตรวจสอบ → สแกนใบหน้า → สมุดบัญชี → สำเร็จ</h1>
      <p>
        ต้นแบบจำลองที่กดใช้งานได้ (Angular) เริ่มที่หน้าเลือกวิธีใส่ข้อมูลบัตร ทุกขั้นใช้ข้อมูลจำลองทั้งหมด
        ไม่มีการส่งข้อมูลหรือภาพออกไปที่ใด
      </p>
    </header>
    <main class="wrap">
      <app-phone />
      <app-flow-panel />
    </main>`,
})
export class App {}
