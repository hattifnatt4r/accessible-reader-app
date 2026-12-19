import { useState } from 'react';
import { getLang, speakLabels, t } from '../utils/i18n';
import { checkForUpdate, UpdateState } from '../utils/appUpdate';
import { Icon } from './Icon';
import buildInfo from '../buildInfo.json';
import './FormButton.css';

const labels: Record<UpdateState, string> = {
  idle: 'Check for update',
  checking: 'Checking...',
  updating: 'Updating...',
  latest: 'Up to date',
  offline: 'No connection',
  failed: 'Update failed',
  unavailable: 'Up to date',
};

export function AppUpdate() {
  const [state, setState] = useState<UpdateState>('idle');
  const title = t('App version') + ': ' + new Date(buildInfo.buildTime).toLocaleString(getLang() === 'ru-RU' ? 'ru-RU' : [], { dateStyle: 'medium', timeStyle: 'short' });
  const busy = state === 'checking' || state === 'updating';

  function onClick() {
    if (busy) return;
    if (window.app.userSettings.globalNarrateButtonclick !== '0') {
      speakLabels([labels.idle]);
    }
    checkForUpdate(setState);
  }

  return (
    <div className="form-group">
      <div className="form-group__title">
        <div className="form-group__narrate" onClick={() => speakLabels([title, labels[state]])}><Icon name="campaign" /></div>
        {title}
      </div>
      <div className="form-group__options">
        <div className={'form-button' + (busy ? ' form-button_selected' : '')} onClick={onClick}>
          {t(labels[state])}
        </div>
      </div>
    </div>
  );
}
