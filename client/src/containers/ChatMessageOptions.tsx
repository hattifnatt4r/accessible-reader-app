import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Modal, ModalBody, ModalHeader } from '../components/Modal';
import { PageButton } from '../components/PageControls';
import { Icon } from '../components/Icon';
import { speakAll } from '../utils/narrate';
import { getLang, t } from '../utils/i18n';
import '../components/FormButton.css';

const CopyOption = observer(({ title, text }: { title: string; text: string }) => {
  const [copyLabel, setCopyLabel] = useState('Copy');

  async function onCopy() {
    if (window.app.userSettings.globalNarrateButtonclick !== '0') {
      speakAll([t(title)], undefined, getLang());
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyLabel('Copied');
    } catch {
      setCopyLabel('Copy failed');
    }
  }

  return (
    <div className="form-group">
      <div className="form-group__title">
        <div className="form-group__narrate" onClick={() => speakAll([t(title)], undefined, getLang())}><Icon name="campaign" /></div>
        {t(title)}
      </div>
      <div className="form-group__options">
        <button
          type="button"
          className="form-button"
          onClick={onCopy}
          aria-live="polite"
          aria-label={copyLabel === 'Copy' ? t(title) : `${t(title)}. ${t(copyLabel)}`}
        >
          {t(copyLabel)}
        </button>
      </div>
    </div>
  );
});

export const ChatMessageOptions = observer((props: { text: string; draft: string | null }) => {
  const { text, draft } = props;
  const [open, setOpen] = useState(false);

  function toggle() {
    setOpen(!open);
  }

  return (
    <>
      <PageButton onClick={toggle} iconSvgname="menu-dots" disabled={!text && !draft} />

      <Modal isOpen={open} toggle={toggle}>
        <ModalHeader toggle={toggle}>
          {t('Message options')}
        </ModalHeader>
        <ModalBody>
          {text && <CopyOption title="Copy to clipboard" text={text} />}
          {draft && <CopyOption title="Copy draft" text={draft} />}
        </ModalBody>
      </Modal>
    </>
  );
});
