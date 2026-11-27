import {
  Component,
  Pipe,
  PipeTransform,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { KycStore } from '../core/kyc-store.service';
import { Timers } from './timers';
import { bookSvg, cardSvg } from './svg';

/** ใช้กับ SVG ที่แอปสร้างเองเท่านั้น (ไม่ใช้กับข้อความจากผู้ใช้) */
@Pipe({ name: 'safeHtml' })
export class SafeHtmlPipe implements PipeTransform {
  private san = inject(DomSanitizer);
  transform(v: string): SafeHtml {
    return this.san.bypassSecurityTrustHtml(v);
  }
}

@Component({
  selector: 'app-bar',
  host: { class: 'dc' },
  template: `<div class="appbar">
    @if (act() !== 'none') {
      <button
        class="ib"
        type="button"
        [attr.aria-label]="act() === 'cancel' ? 'ยกเลิกและกลับระบบต้นทาง' : 'กลับระบบต้นทาง'"
        (click)="press()"
      >
        {{ act() === 'cancel' ? '×' : '‹' }}
      </button>
    }
    <div>
      <b>{{ heading() }}</b><small>{{ sub() }}</small>
    </div>
  </div>`,
})
export class AppBar {
  private store = inject(KycStore);
  heading = input.required<string>();
  sub = input('');
  act = input<'cancel' | 'return-now' | 'none'>('cancel');
  press() {
    this.store.returnTo(this.act() === 'cancel' ? 'cancelled' : 'success');
  }
}

@Component({
  selector: 'app-cam',
  host: { class: 'dc' },
  template: `<div class="camframe" [class.tall]="tall()" [class.scanning]="scan()">
    <ng-content /><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>
  </div>`,
})
export class CamFrame {
  tall = input(false);
  scan = input(false);
}

/** ภาพบัตร/สมุดบัญชี: ภาพที่อัปโหลด หรือภาพจำลอง */
@Component({
  selector: 'app-art',
  host: { class: 'dc' },
  imports: [SafeHtmlPipe],
  template: `@if (uploaded(); as src) {
      <img [src]="src" [alt]="kind() === 'card' ? 'ภาพบัตรที่อัปโหลด' : 'ภาพสมุดบัญชีที่อัปโหลด'" />
    } @else {
      <div class="art" [innerHTML]="svg() | safeHtml"></div>
    }`,
})
export class Art {
  private store = inject(KycStore);
  kind = input.required<'card' | 'book'>();
  uploaded = computed(() => this.store.images()[this.kind()]);
  svg = computed(() =>
    this.kind() === 'card' ? cardSvg(this.store.person()) : bookSvg(this.store.person()),
  );
}

@Component({
  selector: 'app-upload',
  host: { class: 'dc' },
  template: `<label
    class="btn"
    [class.ghost]="ghost()"
    tabindex="0"
    (keydown.enter)="inp.click()"
    (keydown.space)="$event.preventDefault(); inp.click()"
    >{{ label() }}<input
      #inp
      class="vh"
      type="file"
      accept="image/*"
      tabindex="-1"
      [attr.capture]="capture()"
      (change)="pick($event)"
  /></label>`,
})
export class Upload {
  label = input.required<string>();
  capture = input<'environment' | 'user'>('environment');
  ghost = input(false);
  picked = output<string>();
  pick(e: Event) {
    const el = e.target as HTMLInputElement;
    const f = el.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => this.picked.emit(String(r.result));
    r.readAsDataURL(f);
    el.value = '';
  }
}

type CheckState = '' | 'run' | 'on' | 'no';

/**
 * รายการตรวจแบบเคลื่อนไหว: เริ่มเมื่อได้ failAt จาก mock API
 * failAt = -1 ผ่านทั้งหมด, n = ล้มเหลวที่ข้อ n
 */
@Component({
  selector: 'app-checklist',
  host: { class: 'dc' },
  template: `<ul class="chk">
    @for (it of items(); track $index) {
      <li [class]="st()[$index] || ''">{{ it }}</li>
    }
  </ul>`,
})
export class Checklist {
  private t = new Timers();
  items = input.required<string[]>();
  failAt = input<number | null>(null);
  gap = input(600);
  done = output<void>();
  failed = output<void>();
  st = signal<CheckState[]>([]);
  private started = false;

  constructor() {
    effect(() => {
      const f = this.failAt();
      if (f === null || this.started) return;
      this.started = true;
      untracked(() => this.run(f));
    });
  }

  private set(i: number, v: CheckState) {
    this.st.update((a) => {
      const b = [...a];
      b[i] = v;
      return b;
    });
  }

  private run(failAt: number) {
    const n = this.items().length;
    const gap = this.gap();
    for (let i = 0; i < n; i++) {
      this.t.later(() => this.set(i, 'run'), i * gap);
      this.t.later(() => {
        if (i === failAt) {
          this.set(i, 'no');
          this.t.clear();
          this.t.later(() => this.failed.emit(), 800);
          return;
        }
        this.set(i, 'on');
        if (i === n - 1) this.t.later(() => this.done.emit(), 600);
      }, i * gap + gap - 80);
    }
  }
}

/** ใบหน้าจำลองสำหรับ liveness */
@Component({
  selector: 'app-face',
  host: { class: 'dc' },
  template: `<svg
    class="face"
    [class.turn-l]="pose() === 'turn-l'"
    [class.turn-r]="pose() === 'turn-r'"
    [class.blink]="pose() === 'blink'"
    viewBox="0 0 230 290"
    aria-hidden="true"
  >
    <rect width="230" height="290" fill="#dfe7f4" />
    <path d="M26 290 C38 228 80 214 115 214 C150 214 192 228 204 290Z" fill="#3e4f80" />
    <rect x="97" y="178" width="36" height="46" fill="#d9a580" />
    <g>
      <ellipse cx="115" cy="128" rx="58" ry="72" fill="#e7b693" />
      <g class="feat">
        <g class="eyes">
          <ellipse cx="93" cy="130" rx="7" ry="5.5" fill="#2b1d16" />
          <ellipse cx="137" cy="130" rx="7" ry="5.5" fill="#2b1d16" />
        </g>
        <path d="M82 115q11-6 22 0M126 115q11-6 22 0" fill="none" stroke="#2b1d16" stroke-width="3.5" stroke-linecap="round" />
        <path d="M115 135q-6 18 0 22h4" fill="none" stroke="#b9805e" stroke-width="3" stroke-linecap="round" />
        <path d="M100 172q15 10 30 0" fill="none" stroke="#9c4b3d" stroke-width="4" stroke-linecap="round" />
      </g>
      <path d="M57 118 C55 68 85 50 115 50 C150 50 176 70 173 118 C165 93 140 82 115 84 C92 84 70 94 57 118Z" fill="#2b1d16" />
    </g>
  </svg>`,
})
export class Face {
  pose = input<string>('');
}

/** ภาพตัวเอง: เซลฟี่ที่อัปโหลด หรือใบหน้าจำลอง */
@Component({
  selector: 'app-me',
  host: { class: 'dc' },
  imports: [Face],
  template: `@if (store.images().selfie; as src) {
      <img [src]="src" alt="ภาพเซลฟี่" />
    } @else {
      <app-face [pose]="pose()" />
    }`,
})
export class Me {
  store = inject(KycStore);
  pose = input<string>('');
}
