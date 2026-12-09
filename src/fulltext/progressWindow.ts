type Popup = InstanceType<typeof ztoolkit.ProgressWindow>;

type WindowWatcher = {
  registerNotification(observer: object): void;
  unregisterNotification(observer: object): void;
};

export function showProgressWindow(popup: Popup) {
  let window: Window | undefined;
  let hovering = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closeDelay: number | undefined;
  const watcher: WindowWatcher | undefined =
    typeof Services === "undefined" ? undefined : Services.ww;
  const observer = {
    observe(subject: unknown, topic: string) {
      if (topic === "domwindowopened") window = subject as Window;
    },
  };
  watcher?.registerNotification(observer);
  try {
    popup.show(-1);
  } finally {
    watcher?.unregisterNotification(observer);
  }
  const schedule = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (!hovering && closeDelay !== undefined)
      timer = setTimeout(() => popup.close(), closeDelay);
  };
  window?.addEventListener("mouseover", () => {
    hovering = true;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  });
  window?.addEventListener("mouseout", (event: MouseEvent) => {
    const next = event.relatedTarget as Node | null;
    if (
      window &&
      next &&
      (next === window.document || next.ownerDocument === window.document)
    )
      return;
    hovering = false;
    schedule();
  });
  window?.addEventListener("unload", () => {
    if (timer !== undefined) clearTimeout(timer);
  });
  return {
    closeLater(delay: number) {
      closeDelay = delay;
      schedule();
    },
    resize() {
      const target = window;
      if (!target) return;
      setTimeout(() => {
        if (target.closed) return;
        target.sizeToContent();
        const windows = Zotero.ProgressWindowSet as unknown as {
          tile?: (progressWindow: Window) => void;
        };
        windows.tile?.(target);
      }, 0);
    },
  };
}
