declare module '*.svg' {
  const content: string;
  export default content;
}

interface Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}
