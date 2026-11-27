import { Component, computed, inject } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { ICON } from '../shared/svg';
import { SafeHtmlPipe } from '../shared/ui';

@Component({
  selector: 'scr-landing',
  host: { class: 'dc' },
  imports: [SafeHtmlPipe],
  template: `<section class="hero">
    <div class="hero-text">
      <p class="eyebrow">เปิดบัญชีออนไลน์ · ยืนยันตัวตน (eKYC)</p>
      <h1>ยืนยันตัวตนออนไลน์ได้ในไม่กี่นาที</h1>
      <p class="lead">
        ใช้บัตรประจำตัวประชาชนและกล้องของอุปกรณ์ ระบบจะอ่านข้อมูลบัตร ตรวจสอบกับกรมการปกครอง
        และเทียบใบหน้าของคุณกับรูปบนบัตร
      </p>
      <div class="hero-cta">
        @if (resumable()) {
          <button class="btn" (click)="resume()">ทำต่อจากเดิม</button>
          <button class="btn ghost" (click)="store.startKyc()">เริ่มใหม่</button>
        } @else {
          <button class="btn" (click)="store.startKyc()">เริ่มยืนยันตัวตน</button>
        }
      </div>
      <p class="fine">ใช้เวลาประมาณ 3–5 นาที · ข้อมูลถูกเข้ารหัสระหว่างส่ง</p>
    </div>
    <div class="hero-card">
      <h2>สิ่งที่ต้องเตรียม</h2>
      <ul class="need">
        <li><span class="need-ic" [innerHTML]="icon.id | safeHtml"></span><div><b>บัตรประจำตัวประชาชนตัวจริง</b><small>ยังไม่หมดอายุ ไม่ใช่สำเนา</small></div></li>
        <li><span class="need-ic" [innerHTML]="icon.cam | safeHtml"></span><div><b>อุปกรณ์ที่มีกล้อง</b><small>โทรศัพท์ แท็บเล็ต หรือคอมพิวเตอร์ที่มีเว็บแคม</small></div></li>
        <li><span class="need-ic" [innerHTML]="icon.book | safeHtml"></span><div><b>สมุดบัญชีธนาคาร (ไม่บังคับ)</b><small>สำหรับผูกบัญชีรับเงิน</small></div></li>
      </ul>
      <ol class="how">
        <li>ถ่ายรูปบัตรหรือกรอกข้อมูลเอง</li>
        <li>ตรวจสอบข้อมูลกับ DOPA</li>
        <li>สแกนใบหน้า</li>
        <li>แนบสมุดบัญชี (ไม่บังคับ)</li>
      </ol>
    </div>
  </section>`,
})
export class LandingScreen {
  store = inject(KycStore);
  icon = ICON;
  resumable = computed(() => {
    const st = this.store.s();
    return !!st.session && !st.last;
  });
  resume() {
    this.store.hop(this.store.s().route, 'กลับมาทำต่อ');
  }
}
