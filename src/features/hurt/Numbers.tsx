/* The phone numbers that help. On a phone a tap calls them. */
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import './hurt.css';
import './strings';

export function HelpNumbers({ police = true }: { police?: boolean }) {
  return (
    <div className="hu-numbers">
      <a href="tel:15999">
        <Icon name="phone" size={20} />
        <span>
          <b>15999</b>
          {t('Talian Kasih, 24 hours')}
        </span>
      </a>
      <a href="https://wa.me/60192615999" target="_blank" rel="noopener noreferrer">
        <Icon name="chat" size={20} />
        <span>
          <b>WhatsApp</b>
          019-261 5999
        </span>
      </a>
      {police && (
        <a href="tel:999" className="sos">
          <Icon name="phone" size={20} />
          <span>
            <b>999</b>
            {t('In danger')}
          </span>
        </a>
      )}
    </div>
  );
}
