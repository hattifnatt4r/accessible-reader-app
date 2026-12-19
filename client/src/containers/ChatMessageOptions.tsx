import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Modal, ModalBody, ModalHeader } from '../components/Modal';
import { PageButton } from '../components/PageControls';
import { Icon } from '../components/Icon';
import { speakAll } from '../utils/narrate';
import { getLang, t } from '../utils/i18n';
import '../components/FormButton.css';

const COPY_TITLE = 'Copy to clipboard';

export const ChatMessageOptions = observer((props: { text: string }) => {
  const { text } = props;
  const [open, setOpen] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy');

  function toggle() {
    setOpen(!open);
    setCopyLabel('Copy');
  }

  async function onCopy() {
    if (window.app.userSettings.globalNarrateButtonclick !== '0') {
      speakAll([t('Copy')], undefined, getLang());
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyLabel('Copied');
    } catch {
      setCopyLabel('Copy failed');
    }
  }

  return (
    <>
      <PageButton onClick={toggle} iconSvgname="menu-dots" disabled={!text} />

      <Modal isOpen={open} toggle={toggle}>
        <ModalHeader toggle={toggle}>
          {t('Message options')}
        </ModalHeader>
        <ModalBody>
          <div className="form-group">
            <div className="form-group__title">
              <div className="form-group__narrate" onClick={() => speakAll([t(COPY_TITLE)], undefined, getLang())}><Icon name="campaign" /></div>
              {t(COPY_TITLE)}
            </div>
            <div className="form-group__options">
              <div className="form-button" onClick={onCopy}>{t(copyLabel)}</div>
            </div>
          </div>
        </ModalBody>
      </Modal>
    </>
  );
});
