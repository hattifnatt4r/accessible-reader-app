import { speakAll } from './narrate';

const ru: Record<string, string> = {
  'Message options': 'Действия с сообщением',
  'Copy to clipboard': 'Скопировать сообщение',
  'Copy draft': 'Скопировать черновик',
  'Copy': 'Копировать',
  'Copied': 'Скопировано',
  'Copy failed': 'Не удалось скопировать',
  'Are you sure?': 'Вы уверены?',
  'Click Send to save the edits': 'Нажмите «Отправить», чтобы сохранить изменения',
  'Send': 'Отправить',
  'Exit without saving': 'Выйти без сохранения',
  'Exit': 'Выйти',

  'On': 'Включено',
  'Off': 'Выключено',
  'Sound Volume (global)': 'Громкость звука (общая)',
  'Narrate Speed (global)': 'Скорость озвучивания (общая)',
  'Narrate feature is not supported in your browser.': 'Озвучивание не поддерживается в вашем браузере.',

  'App version': 'Версия приложения',
  'Check for update': 'Проверить обновления',
  'Checking...': 'Проверка...',
  'Updating...': 'Обновление...',
  'Up to date': 'Обновлений нет',
  'No connection': 'Нет соединения',
  'Update failed': 'Не удалось обновить',

  'Viewer settings': 'Настройки просмотра',
  'Viewer Font Size': 'Размер шрифта',
  'Narrate when selecting text': 'Озвучивать выбранный текст',
  'Edit inline': 'Редактировать в тексте',
};

export const getLang = () =>
  window.app.userSettings.editorLayout?.toString() === '4' ? 'ru-RU' : 'en-US';

export const t = (text: string) => (getLang() === 'ru-RU' && ru[text]) || text;

export function speakLabels(labels: string[]) {
  const texts = labels.map(t);
  const isEnglish = texts.some(text => /[a-z]/i.test(text));
  speakAll(texts, undefined, isEnglish ? 'en-US' : getLang());
}
