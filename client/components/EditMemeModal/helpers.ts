const focusableSelector = [
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const isVisible = (element: HTMLElement): boolean =>
  element.checkVisibility?.() ??
  (element.offsetWidth > 0 ||
    element.offsetHeight > 0 ||
    element.getClientRects().length > 0);

export const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    isVisible,
  );
