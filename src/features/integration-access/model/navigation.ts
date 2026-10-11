// Seam over the full-page navigation so tests can observe it without leaving jsdom.
export function leaveFor(url: string): void {
  window.location.assign(url)
}
