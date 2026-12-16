/// <reference lib="es2023" />

interface ImportMetaGlobOptions {
  eager?: boolean;
}

interface ImportMeta {
  glob<T = unknown>(pattern: string, options: { eager: true }): Record<string, T>;
  glob<T = unknown>(pattern: string, options?: ImportMetaGlobOptions): Record<string, () => Promise<T>>;
}
