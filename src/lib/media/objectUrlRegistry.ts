interface TrackedUrl {
  url: string;
  scope: string;
}

class ObjectUrlRegistry {
  private entries = new Map<string, TrackedUrl>();

  create(source: Blob | MediaSource, scope = 'global'): string {
    const url = URL.createObjectURL(source);
    this.entries.set(url, { url, scope });
    return url;
  }

  revoke(url: string | null | undefined): void {
    if (!url) return;
    if (this.entries.has(url)) {
      URL.revokeObjectURL(url);
      this.entries.delete(url);
    } else if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }

  revokeScope(scope: string): void {
    for (const [url, entry] of this.entries.entries()) {
      if (entry.scope === scope) {
        URL.revokeObjectURL(url);
        this.entries.delete(url);
      }
    }
  }

  revokeAll(): void {
    for (const url of this.entries.keys()) {
      URL.revokeObjectURL(url);
    }
    this.entries.clear();
  }

  count(scope?: string): number {
    if (!scope) return this.entries.size;
    let total = 0;
    for (const entry of this.entries.values()) {
      if (entry.scope === scope) total++;
    }
    return total;
  }
}

export const objectUrlRegistry = new ObjectUrlRegistry();

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}