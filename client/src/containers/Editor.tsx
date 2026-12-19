import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import { Icon } from '../components/Icon';
import { Modal, ModalBody, ModalHeader } from '../components/Modal';
import { EditorSettings } from './EditorSettings';
import { clickWithDelay, getTextAroundCursor } from './EditorUtils';
import { speakAll } from '../utils/narrate';
import { getLang, t } from '../utils/i18n';
import '../components/FormButton.css';
import './Editor.css';

type CharType = { id: string, val: string, label: string };
const simpleChars: string[] = 'abcdefghijklmnopqrstuvwxyzабвгдеёжзийклмнопрстуфхцчшщьъыэюя.,1234567890+-=()*@":!?_'.split('');
let otherChars : CharType[] = [
  { id: 'space', val: ' ', label: ' ' },
  { id: 'more', val: ' ', label: '...' },
];
const allChars = [...otherChars, ...simpleChars.map(char => ({ id: char, val: char, label: char }))];

type LayoutType = { id: string, label: string, cols: number, rows: number, m1: string[], m2: string[], m3: string[], keysTop: string[], doubleWidth: string[], tripleWidth: string[], lang?: string };

const languages = [
  { id: 'en-US', char: 'abcdefghijklmnopqrstuvwxyz'},
  { id: 'ru-RU', char: 'абвгдеёжзийклмнопрстуфхцчшщьъыэюя' }
];

const layouts : LayoutType[] = [
  { id: '1',
    label: '1',
    cols: 9,
    rows: 5,
    m1: ['reset', '', 'save', '', ',', 'read', 'erase',
      'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o',
      'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l',
      'z', 'x', 'c', 'v', 'b', 'n', 'm', '.', 'p',
      'more', '', 'space', 'prev', 'next',
    ],
    m2: [
      'reset', '', 'save', '', '', 'read', 'erase',
      '1', '2', '3', '4', '5', '6', '7', '8', '9',
      '@', '+', '=', '(', ')', '*', '_', '', '0',
      '', '.', ',', '!', '?', '"', ':', '-', '',
      'more', '', 'space', 'prev', 'next',
    ],
    m3: [],
    keysTop: ['exit', 'settings'],
    doubleWidth: ['prev', 'next', 'read', 'erase'],
    tripleWidth: ['space'],
  },
  { id: '2',
    label: '2',
    cols: 9,
    rows: 4,
    m1: [//'reset'
      'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o',
      'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l',
      'z', 'x', 'c', 'v', 'b', 'n', 'm', '.', 'p',
      'more', 'read', ',', 'space', 'prev', 'next',
    ],
    m2: [
      '1', '2', '3', '4', '5', '6', '7', '8', '9',
      '@', '+', '=', '(', ')', '*', '_', '', '0',
      '', '.', ',', '!', '?', '"', ':', '-', '',
      'more', 'read', '', 'space', 'prev', 'next',
    ],
    m3: [],
    keysTop: ['exit','settings', 'save', 'erase'],
    doubleWidth: ['prev', 'next', 'space'],
    tripleWidth: [],
  },
  { id: '3',
    label: '3',
    cols: 8,
    rows: 4,
    m1: [//'reset', ',', '.'
      'w', 'e', 'r', 't', 'y', 'u', 'i', 'o',
      'a', 's', 'd', 'f', 'g', 'h', 'j', 'k',
      'z', 'x', 'c', 'v', 'b', 'n', 'm', 'l',
      'more', 'q','p', 'space', 'read', 'prev', 'next',
    ],
    m2: [//'reset', ',', '.'
      '1', '2', '3', '4', '5', '6', '7', '8',
      '@', '+', '=', '(', ')', '*', '9', '0',
      '', '.', ',', '!', '?', '-', '"', ':',
      'more', '', '', 'space', 'read',  'prev', 'next',
    ],
    m3: [],
    keysTop: ['exit','settings', 'save', 'erase'],
    doubleWidth: ['space'],
    tripleWidth: [],
  },

  { id: '4',
    label: '#4 Ru',
    cols: 9,
    rows: 5,
    m1: ['more2', 'й','ж', 'э', 'х', 'read', 'erase',
      'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з',
      'ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д',
      'я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю',
      'more', '.', 'space', 'readword', 'prev', 'next',
    ],
    m2: [
      'reset', '', '', '', '', 'read', 'erase',
      '1', '2', '3', '4', '5', '6', '7', '8', '9',
      '@', '+', '=', '(', ')', '*', '_', '', '0',
      '', '.', ',', '!', '?', '"', ':', '-', '',
      'more', '', 'space', 'readword', 'prev', 'next',
    ],
    m3: ['more2', '','', '', '', 'read', 'erase',
      'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o',
      'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l',
      'z', 'x', 'c', 'v', 'b', 'n', 'm', '.', 'p',
      'more', '.', 'space', 'readword', 'prev', 'next',
    ],
    keysTop: ['exit', 'settings', 'save'],
    doubleWidth: ['prev', 'next', 'read', 'erase', 'space'],
    tripleWidth: [],
    lang: 'ru-RU',
  },
];

const handleClickWithDelay = clickWithDelay();

const CONFIRM_EXIT_TITLE = 'Are you sure?';
const CONFIRM_EXIT_TEXT = 'Click Send to save the edits';
const EXIT_WITHOUT_SAVING = 'Exit without saving';
const CONFIRM_EXIT_GUARD_MS = 500;

export const Editor = observer((props: { open: boolean, text: string, draft?: string, onChange?: (text: string) => void, toggle: () => void, save: (textEdited: string) => void | Promise<void>, readonly?: boolean, isChat?: boolean }) => {
  const { open, text, draft, onChange, toggle, save, readonly, isChat } = props;
  const [textvalue, setTextvalue] = useState<string>('');
  const [cursor, setCursor] = useState<number>(0);
  const [mode, setMode] = useState<string>('m1');
  const [typeFlash, setTypeFlash] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [confirmExit, setConfirmExit] = useState<boolean>(false);
  const confirmOpenedAt = useRef<number>(0);
  const flashTimer = useRef<number | undefined>(undefined);
  const tapDownPos = useRef<{ x: number, y: number } | null>(null);
  const appStore = window.app;

  const layoutID = appStore.userSettings.editorLayout || '2';
  const layout : LayoutType = layouts.find(l => l.id === layoutID.toString()) || layouts[0];

  const tapEvent = appStore.userSettings.editorTapEvent || 'click';
  const tapMaxDistance = 30;
  function tapProps(handler: (e: React.MouseEvent | React.PointerEvent) => void) {
    if (tapEvent === 'down') return { onPointerDown: handler };
    if (tapEvent === 'up') {
      return {
        onPointerDown: (e: React.PointerEvent) => { tapDownPos.current = { x: e.clientX, y: e.clientY }; },
        onPointerUp: (e: React.PointerEvent) => {
          const d = tapDownPos.current;
          if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) <= tapMaxDistance) handler(e);
        },
      };
    }
    return { onClick: handler };
  }

  function narrateOnInput(char: string) {
    if (window.app.userSettings.editorNarrateInput !== '0') {
      let lang;
      const langConfig = languages.find(l => l.id === layout.lang);
      if (langConfig){
        const regex = new RegExp(`^[${langConfig.char}]*$`);
        if (regex.test(char)) {
          lang = layout.lang;
        }
      }
      speakAll([char], undefined, lang);
    }
  }
  
  function handleNext() {
    handleClickWithDelay(() => {
      if (cursor < textvalue.length) {
        setCursor(cursor + 1);
        narrateOnInput(textvalue[cursor]);
      }
    });
  }
  function handlePrev() {
    handleClickWithDelay(() => {
      if (cursor > 0) {
        setCursor(cursor - 1);

        narrateOnInput(textvalue[cursor - 1]);
      }
    });
  }
  function handleErase() {
    handleClickWithDelay(() => {
      if (cursor > 0) {
        setTextvalue(textvalue.substring(0, cursor-1) + textvalue.substring(cursor, textvalue.length));
        setCursor(cursor - 1);
      }
    });
  }
  const flashKeyboard = appStore.userSettings.editorFlashKeyboard === '1';
  const flashLetter = appStore.userSettings.editorFlashLetter === '1';

  function flashOnType() {
    if (!flashKeyboard && !flashLetter) return;
    setTypeFlash(true);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setTypeFlash(false), 1000);
  }

  function handleEnterChar(char: string) {
    handleClickWithDelay(() => {
      setTextvalue(textvalue.substring(0, cursor) + char + textvalue.substring(cursor, textvalue.length));
      setCursor(cursor + 1);
      flashOnType();
      narrateOnInput(char);
    });
  }

  function handleKeyboardChar(char: string) {
    const mapSomeKeys: {[key:string] : string} = { 'Enter': '\n' };
    char = mapSomeKeys[char] || char;
    setCursor((prevCursor) => {
      setTextvalue((prevTextvalue) => {
        const newTextvalue = prevTextvalue.substring(0, prevCursor) + char + prevTextvalue.substring(prevCursor);
        return newTextvalue;
      });
      return prevCursor + 1;
    });
    flashOnType();
    narrateOnInput(char);
  }
  function getCursorFromPoint(x: number, y: number) : number | null {
    const container = document.getElementById('fedit__text');
    if (!container) return null;

    let node: Node | null = null;
    let offset = 0;
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node, offset: number } | null };
    if (doc.caretPositionFromPoint) {
      const p = doc.caretPositionFromPoint(x, y);
      if (p) { node = p.offsetNode; offset = p.offset; }
    } else if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      if (r) { node = r.startContainer; offset = r.startOffset; }
    }
    if (!node || !container.contains(node)) return null;

    let pos = 0;
    let found = false;
    function walk(n: Node) {
      if (found) return;
      if (n === node) {
        if (n.nodeType === Node.TEXT_NODE) { pos += offset; }
        found = true;
        return;
      }
      if (n.nodeType === Node.TEXT_NODE) {
        pos += (n.textContent || '').length;
        return;
      }
      const el = n as HTMLElement;
      if (el.classList && el.classList.contains('fedit__cursor')) {
        if (el.contains(node)) { found = true; }
        return;
      }
      if (el.tagName === 'BR') {
        pos += 1;
        return;
      }
      n.childNodes.forEach(walk);
    }
    walk(container);
    if (!found) return null;
    return Math.min(pos, textvalue.length);
  }

  function readWordAtPoint(x: number, y: number) {
    const pos = getCursorFromPoint(x, y);
    if (pos === null) return;
    const isSep = (c: string) => c === ' ' || c === '\n';
    let start = Math.min(pos, textvalue.length);
    let end = start;
    while (start > 0 && !isSep(textvalue[start - 1])) start--;
    while (end < textvalue.length && !isSep(textvalue[end])) end++;
    speakWord(textvalue.slice(start, end).trim());
  }

  function speakWord(word: string) {
    if (!word) return;
    let lang;
    const langConfig = languages.find(l => l.id === layout.lang);
    if (langConfig) {
      const regex = new RegExp(`^[${langConfig.char}]*$`);
      if (regex.test(word.toLowerCase())) lang = layout.lang;
    }
    speakAll([word], undefined, lang);
  }

  function handleReadWord() {
    const [, wordBefore, wordAfter] = getTextAroundCursor(textvalue, cursor);
    speakWord((wordBefore + wordAfter).trim());
  }

  function handleTextClick(e: React.MouseEvent | React.PointerEvent) {
    handleClickWithDelay(() => {
      const pos = getCursorFromPoint(e.clientX, e.clientY);
      if (pos === null) return;
      setCursor(pos);
      if (pos > 0) { narrateOnInput(textvalue[pos - 1]); }
    });
  }

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    try {
      await save(textvalue);
      if (isChat && !text) {
        setTextvalue('');
        setCursor(0);
      }
    } finally {
      setSaving(false);
    }
  }
  function handleExit() {
    const hasUnsavedEdits = isChat && text && textvalue !== text;
    if (!hasUnsavedEdits || saving) return toggle();
    confirmOpenedAt.current = Date.now();
    setConfirmExit(true);
  }
  function closeConfirm(action?: () => void, label?: string) {
    if (Date.now() - confirmOpenedAt.current < CONFIRM_EXIT_GUARD_MS) return;
    setConfirmExit(false);
    if (label && appStore.userSettings.globalNarrateButtonclick !== '0') speakAll([t(label)], undefined, getLang());
    action?.();
  }
  function handleReset() {
    setTextvalue(text);
    setCursor(0);
  }
  function handleRead() {
    speakAll([textvalue]);
  }
  function handleToggleMode() {
    handleClickWithDelay(() => {
      if (mode === 'm1') { setMode('m2'); }
      else { setMode('m1'); }
    });
  }
  function handleToggleMode2() {
    handleClickWithDelay(() => {
      if (mode === 'm1') { setMode('m3'); }
      else { setMode('m1'); }
    });
  }

  const keyHandlersRef = useRef({ handleErase, handleNext, handlePrev, confirmExit });
  keyHandlersRef.current = { handleErase, handleNext, handlePrev, confirmExit };

  function onKeydown(event: KeyboardEvent) {
    if (keyHandlersRef.current.confirmExit) return;
    handleClickWithDelay(() => {
      const key = event.key;

      if (key === 'Backspace') { keyHandlersRef.current.handleErase(); }
      else if (key === 'ArrowRight') { keyHandlersRef.current.handleNext(); }
      else if (key === 'ArrowLeft') { keyHandlersRef.current.handlePrev(); }
      else if ([...simpleChars, ' ', 'enter'].includes(key.toLowerCase())) {
        handleKeyboardChar(key);
      }
    })
  }

  useEffect(() => {
    document.querySelector('.fedit__cursor')?.scrollIntoView({ block: 'nearest' });
  }, [textvalue, cursor]);

  useEffect(() => {
    onChange?.(textvalue);
  }, [textvalue]);

  useEffect(() => {
    const initial = draft ?? text;
    setTextvalue(initial);
    setCursor(initial.length);

    document.removeEventListener("keydown", onKeydown);
    document.addEventListener("keydown", onKeydown);
    return function cleanup() {
      document.removeEventListener("keydown", onKeydown);
    };
  }, [text]);


  if (!open) return null;


  const modeIndex : 'm1' | 'm2' | 'm3' = mode === 'm1' ? 'm1' : (mode === 'm2' ? 'm2' : 'm3');
  const clContainer = {
    'fedit': 1,
    ['fedit_l' + layoutID]: 1,
  };

  const fontSize = appStore.userSettings.editorFontSize || '100';
  const clText = {
    'fedit__text': 1,
    ['fedit__text_' + fontSize]: 1,
  };

  const clButton = (id: string, idFunc?: boolean) => ({
    'fedit__btn': 1,
    'fedit__btn_double': layout.doubleWidth.includes(id),
    'fedit__btn_triple': layout.tripleWidth.includes(id),
    'fedit__btn_empty': !id,
    'fedit__btn_top': layout.keysTop.includes(id),
    'fedit__btn_func': idFunc,
    'fedit__btn_lang': ['more2'].includes(id),
    'fedit__btn_colored': ['save', 'read', 'readword'].includes(id),
    'fedit__btn_disabled': ['save'].includes(id) && (readonly || saving),
  });
  const buttons = [
    { id: 'prev', comp: <div {...tapProps(handlePrev)} className={classNames(clButton('prev', true))} id="fedit-prev" key="prev"><div className="fedit__btn-wrap"><Icon name="keyboard_arrow_left" /></div></div> },
    { id: 'next', comp: <div {...tapProps(handleNext)} className={classNames(clButton('next', true))} id="fedit-next" key="next"><div className="fedit__btn-wrap"><Icon name="keyboard_arrow_right" /></div></div> },
    { id: 'erase', comp: <div {...tapProps(handleErase)} className={classNames(clButton('erase', true))} id="fedit-erase" key="erase"><div className="fedit__btn-wrap"><Icon name="backspace" /></div></div> },
    { id: 'reset', comp: <div {...tapProps(handleReset)} className={classNames(clButton('reset', true))} key="reset"><div className="fedit__btn-wrap"><Icon name="refresh" /></div></div> },
    { id: 'save', comp: <div {...tapProps(handleSave)} className={classNames(clButton('save', true))} key="save"><div className="fedit__btn-wrap">{saving ? '...' : <Icon name={isChat ? 'send' : 'save'} />}</div></div> },
    { id: 'exit', comp: <div {...tapProps(handleExit)} className={classNames(clButton('exit', true))} key="exit"><div className="fedit__btn-wrap"><Icon name="close" /></div></div> },
    { id: 'read', comp: <div {...tapProps(handleRead)} className={classNames(clButton('read', true))} key="read"><div className="fedit__btn-wrap"><Icon name="campaign" /></div></div> },
    { id: 'readword', comp: <div {...tapProps(handleReadWord)} className={classNames(clButton('readword', true))} key="readword"><div className="fedit__btn-wrap"><Icon name="campaign" /></div></div> },
    { id: 'more', comp: <div {...tapProps(handleToggleMode)} className={classNames(clButton('toggleview', true))} key="toggleview"><div className="fedit__btn-wrap">...</div></div> },
    { id: 'more2', comp: <div {...tapProps(handleToggleMode2)} className={classNames(clButton('more2', true))} key="toggleview2"><div className="fedit__btn-wrap">En/Ru</div></div> },
    { id: 'settings', comp: <EditorSettings className={classNames(clButton('settings', true))} key="settings"><div className="fedit__btn-wrap"><Icon name="settings" /></div></EditorSettings> },
  ];
  const [textBeforeCursor, wordBeforeCursor, wordAfterCursor, textAfterCursor] = getTextAroundCursor(textvalue, cursor);

  const colorVowelsOn = appStore.userSettings.editorColorVowels === '1';
  function colorVowels(text: string) {
    if (!colorVowelsOn) return text;
    return text.split(/([aeiouаеёиоуыэюя]+)/i).map((seg, i) => (i % 2 ? <span className="fedit__vowel" key={i}>{seg}</span> : seg));
  }
  function getTextMultiline(text: string) {
    const lines = text.split('\n');
    return lines.map((t, i) => <span key={i}>{colorVowels(t)}{i < lines.length-1 && <br />}</span>)
  }
  return (
    <div className={classNames(clContainer)} style={{ '--btn-fw': appStore.userSettings.editorButtonFontWeight || '500' } as React.CSSProperties}>
      <div
        className={classNames(clText)}
        id="fedit__text"
        onPointerDown={(e) => {
          tapDownPos.current = { x: e.clientX, y: e.clientY };
          if (tapEvent === 'down') handleTextClick(e);
        }}
        onPointerUp={(e) => {
          const d = tapDownPos.current;
          if (d && Math.abs(e.clientX - d.x) > tapMaxDistance) {
            readWordAtPoint((d.x + e.clientX) / 2, (d.y + e.clientY) / 2);
            return;
          }
          if (tapEvent === 'up') handleTextClick(e);
        }}
        onClick={(e) => {
          if (tapEvent !== 'click') return;
          const d = tapDownPos.current;
          if (d && Math.abs(e.clientX - d.x) > tapMaxDistance) return;
          handleTextClick(e);
        }}
      >
        {getTextMultiline(textBeforeCursor)}
        <span className="fedit__cursor-word">
          {getTextMultiline(wordBeforeCursor.slice(0, -1))}
          <span className={classNames({ 'fedit__newchar': 1, 'fedit__newchar_flash': typeFlash && flashLetter })}>{colorVowels(wordBeforeCursor.slice(-1))}</span>
          <span className="fedit__cursor">|</span>
          {getTextMultiline(wordAfterCursor)}
        </span>
        {' '}{getTextMultiline(textAfterCursor)}
      </div>

      <div className={classNames({ 'fedit__controls': 1, 'fedit__controls_flash': typeFlash && flashKeyboard })}>
        {layout[modeIndex].map((key: string, ii: number) => {
            if (['prev', 'next', 'save', 'reset', 'erase', 'exit', 'settings', 'read', 'readword', 'more', 'more2'].includes(key)) {
              const btn = buttons.find(b => b.id === key);
              return btn?.comp;
            }
            if (!key) {
              return <div className={classNames(clButton(key))} key={ii}>-</div>
            }
            const char = allChars.find((ch: CharType) => ch.id === key) || { id: '', val: '', label: '' };
            return (
              <div {...tapProps(() => handleEnterChar(char.val))} className={classNames(clButton(char.id))} id={'fedit-' + char.id} key={ii}>
                <div className="fedit__btn-wrap">
                  <span>{char.label}</span>
                </div>
              </div>);
        })}
      </div>

      <div className="fedit__controls-top">
        {layout.keysTop.map((key: string, ii: number) => {
            const btn = buttons.find(b => b.id === key);
            return btn?.comp;
        })}
      </div>

      <Modal isOpen={confirmExit} toggle={() => closeConfirm()}>
        <ModalHeader toggle={() => closeConfirm()}>
          {t(CONFIRM_EXIT_TITLE)}
        </ModalHeader>
        <ModalBody>
          <div className="form-group">
            <div className="form-group__title">
              <div className="form-group__narrate" onClick={() => speakAll([t(CONFIRM_EXIT_TITLE), t(CONFIRM_EXIT_TEXT)], undefined, getLang())}><Icon name="campaign" /></div>
              {t(CONFIRM_EXIT_TEXT)}
            </div>
            <div className="form-group__options">
              <div className="form-button form-button_selected" {...tapProps(() => closeConfirm(handleSave, 'Send'))}>
                <Icon name="send" className="fedit__confirm-icon" />{t('Send')}
              </div>
            </div>
          </div>
          <div className="form-group">
            <div className="form-group__title">
              <div className="form-group__narrate" onClick={() => speakAll([t(EXIT_WITHOUT_SAVING)], undefined, getLang())}><Icon name="campaign" /></div>
              {t(EXIT_WITHOUT_SAVING)}
            </div>
            <div className="form-group__options">
              <div className="form-button form-button_danger" {...tapProps(() => closeConfirm(toggle, 'Exit'))}>
                <Icon name="close" className="fedit__confirm-icon" />{t('Exit')}
              </div>
            </div>
          </div>
        </ModalBody>
      </Modal>
    </div>
  );
});

