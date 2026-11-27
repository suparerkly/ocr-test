import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { ICON } from '../shared/svg';
import { SafeHtmlPipe } from '../shared/ui';
import { MethodScreen } from '../screens/method.screen';
import { OcrScreen } from '../screens/ocr.screen';
import { InfoScreen } from '../screens/info.screen';
import { ReviewScreen } from '../screens/review.screen';
import { CardScreen } from '../screens/card.screen';
import { FaceScreen } from '../screens/face.screen';
import { BankScreen } from '../screens/bank.screen';
import { BackScreen, DoneScreen } from '../screens/result.screens';

@Component({
  selector: 'app-phone',
  host: { class: 'dc' },
  imports: [SafeHtmlPipe, MethodScreen, OcrScreen, InfoScreen, ReviewScreen, CardScreen, FaceScreen, BankScreen, DoneScreen, BackScreen],
  template: `<section class="device" aria-label="หน้าจอโทรศัพท์จำลอง">
    <div class="urlbar" [class.flash]="flash()">
      <span class="lock" [innerHTML]="lock | safeHtml"></span><span>{{ store.url() }}</span>
    </div>
    <div class="screen" #screen>
      @switch (store.route()) {
        @case ('method') { <scr-method /> }
        @case ('ocr') { <scr-ocr /> }
        @case ('info') { <scr-info /> }
        @case ('review') { <scr-review /> }
        @case ('card') { <scr-card /> }
        @case ('face') { <scr-face /> }
        @case ('bank') { <scr-bank /> }
        @case ('done') { <scr-done /> }
        @case ('back') { <scr-back /> }
      }
    </div>
  </section>`,
})
export class Phone {
  store = inject(KycStore);
  lock = ICON.lock;
  flash = signal(false);
  private screen = viewChild.required<ElementRef<HTMLElement>>('screen');
  private last = '';
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    // แฟลชแถบที่อยู่ทุกครั้งที่ URL เปลี่ยน (จำลองการ redirect)
    effect(() => {
      const u = this.store.url();
      untracked(() => {
        if (this.last && u !== this.last) {
          this.flash.set(false);
          clearTimeout(this.timer);
          requestAnimationFrame(() => this.flash.set(true));
          this.timer = setTimeout(() => this.flash.set(false), 950);
        }
        this.last = u;
      });
    });
    // เลื่อนหน้าจอขึ้นบนสุดเมื่อเปลี่ยนหน้าหรือขั้นตอน
    effect(() => {
      const s = this.store.s();
      void [s.route, s.ocrStep, s.reviewStep, s.cardStep, s.faceStep, s.bankStep];
      untracked(() => (this.screen().nativeElement.scrollTop = 0));
    });
  }
}
