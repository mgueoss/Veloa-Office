export class Autosave {
  private timer?: ReturnType<typeof setTimeout>;
  private running?: Promise<boolean>;
  private dirty = false;
  constructor(
    private write: () => Promise<void>,
    private report: (status: "saving" | "saved" | Error) => void,
  ) {}
  get pending() {
    return this.dirty || !!this.running;
  }
  changed() {
    this.dirty = true;
    this.report("saving");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 500);
  }
  flush(): Promise<boolean> {
    clearTimeout(this.timer);
    if (this.running) return this.running;
    if (!this.dirty) return Promise.resolve(true);
    this.running = this.drain().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }
  private async drain() {
    this.report("saving");
    try {
      while (this.dirty) {
        this.dirty = false;
        await this.write();
      }
      this.report("saved");
      return true;
    } catch (e) {
      clearTimeout(this.timer);
      this.dirty = true;
      this.report(e instanceof Error ? e : new Error());
      return false;
    }
  }
}
