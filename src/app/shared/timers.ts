import { DestroyRef, inject } from '@angular/core';

/** ตัวจับเวลาที่ถูกล้างอัตโนมัติเมื่อ component ถูกทำลาย (ต้องสร้างใน injection context) */
export class Timers {
  private ids: ReturnType<typeof setTimeout>[] = [];
  private frames: number[] = [];
  alive = true;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.alive = false;
      this.clear();
    });
  }

  later(fn: () => void, ms: number) {
    this.ids.push(setTimeout(fn, ms));
  }

  frame(fn: FrameRequestCallback) {
    this.frames.push(requestAnimationFrame(fn));
  }

  clear() {
    this.ids.forEach(clearTimeout);
    this.frames.forEach(cancelAnimationFrame);
    this.ids = [];
    this.frames = [];
  }
}
