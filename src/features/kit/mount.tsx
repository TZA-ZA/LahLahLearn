import { Component, type ReactElement, type ReactNode, StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { teardowns } from '../../app/core/routes.js';
import './kit.css';
import { t } from './i18n';

class Catch extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override componentDidCatch(e: unknown) {
    console.error(e);
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="wrap">
        <div className="fx-note" role="alert">
          <b>{t('Something went wrong on this page.')}</b>
          <button className="btn pri sm" onClick={() => this.setState({ broken: false })}>
            {t('Try again')}
          </button>
        </div>
      </div>
    );
  }
}

/** Show a React screen inside the app's page area. It is taken down when the child goes somewhere else. */
export function mountPage(el: ReactElement): void {
  const page = document.getElementById('page');
  if (!page) return;
  page.innerHTML = '';
  mountIn(page, el, teardowns as (() => void)[]);
}

/** Show a React part inside any element. Returns a function that removes it. */
export function mountIn(parent: HTMLElement, el: ReactElement, onLeave?: (() => void)[]): () => void {
  const host = document.createElement('div');
  host.className = 'fx';
  host.setAttribute('data-notr', '');
  parent.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <StrictMode>
        <Catch>{el}</Catch>
      </StrictMode>,
    ),
  );
  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    // React may still be handling the click that led here
    queueMicrotask(() => root.unmount());
    host.remove();
  };
  onLeave?.push(leave);
  return leave;
}
