/** Print one part of the page on its own sheet. */
export function printPart(el: HTMLElement | null): void {
  if (!el) return;
  const host = document.createElement('div');
  host.className = 'fx gu-paper-host';
  host.append(el.cloneNode(true));
  document.body.append(host);
  document.documentElement.classList.add('gu-print');
  const done = () => {
    document.documentElement.classList.remove('gu-print');
    host.remove();
    removeEventListener('afterprint', done);
  };
  addEventListener('afterprint', done);
  print();
  // browsers without the event (or with a printing window that does not wait)
  setTimeout(done, 60000);
}
