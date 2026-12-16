import { useState } from 'react';
import { Modal, ModalBody, ModalHeader } from '../components/Modal';
import { PageButton } from '../components/PageControls';
import { Icon } from '../components/Icon';
import { speakAll } from '../utils/narrate';
import '../components/FormButton.css';

const COPY_TITLE = 'Copy to clipboard';

export function ChatMessageOptions(props: { text: string }) {
  const { text } = props;
  const [open, setOpen] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy');

  function toggle() {
    setOpen(!open);
    setCopyLabel('Copy');
  }

  async function onCopy() {
    if (window.app.userSettings.globalNarrateButtonclick !== '0') {
      speakAll(['Copy']);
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
          Message options
        </ModalHeader>
        <ModalBody>
          <div className="form-group">
            <div className="form-group__title">
              <div className="form-group__narrate" onClick={() => speakAll([COPY_TITLE])}><Icon name="campaign" /></div>
              {COPY_TITLE}
            </div>
            <div className="form-group__options">
              <div className="form-button" onClick={onCopy}>{copyLabel}</div>
            </div>
          </div>
        </ModalBody>
      </Modal>
    </>
  );
}
