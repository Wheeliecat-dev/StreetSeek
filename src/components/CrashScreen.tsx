import { Component, type ReactNode } from 'react';
import { t } from '../lib/language';
import { tallyCrash } from '../lib/tally';
import { Report } from './Report';

interface Props {
  /** The page or game inside, for the owner's numbers. */
  where: string;
  children: ReactNode;
}

/** Shows a way out when something inside breaks. Without it React leaves an empty page. */
export class CrashScreen extends Component<Props, { crashed: boolean }> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error: unknown) {
    tallyCrash(this.props.where, error);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main className="message" role="alert">
        <h1>{t('Something went wrong')}</h1>
        <p>{t('This part of StreetSeek stopped working. Reloading often helps.')}</p>
        <div className="row">
          <button className="btn primary" onClick={() => location.reload()}>{t('Reload')}</button>
          {/* Loads the whole site again, which a link to "#/" would not. */}
          <a className="btn" href={import.meta.env.BASE_URL}>{t('Back to menu')}</a>
        </div>
        <Report />
      </main>
    );
  }
}
