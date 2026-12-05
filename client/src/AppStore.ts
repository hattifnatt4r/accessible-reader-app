import { makeObservable, observable, action } from "mobx";
import { UserInfoType, UserSettingsType } from "./consts/dataTypes";
import { post } from "./utils/query";
import { onLogin } from "./utils/offline";

const userInfoDefault: UserInfoType = { login_name: '', id: 1, email: '', fullname: '' };
const userSettingsDefault: UserSettingsType = {
  globalVolume: '100',
  globalNarrateRate: '100',
  globalNarrateButtonclick: '1',
  filesNarrateSelection: '1',
  readerFontSize: '100',
  readerNarrateSelection: '1',
  editorFontSize: '125',
  editorNarrateSelection: '1',
  editorNarrateInput: '1',
  editorLayout: '2',
  editorClickDelay: '0',
  editorButtonFontWeight: '500',
  editorTapEvent: 'click',
  editorColorVowels: '0',
  editorFlashKeyboard: '0',
  editorFlashLetter: '0',
};

export class AppStore {
  @observable userSettings : UserSettingsType = userSettingsDefault;
  @observable userInfo: UserInfoType = userInfoDefault;
  @observable userId: string = '';
  @observable isLoadingSession: boolean = true;
  @observable isOffline: boolean = false;
  @observable pendingCount: number = 0;

  constructor() {
    makeObservable(this);

    const settings = localStorage.getItem('userSettings');
    if (settings) {
      const s = JSON.parse(settings);
      this.userSettings = { ...userSettingsDefault, ...s };
    }

    this.loadUser();

  }

  loadUser = async () => {
    const res = await post('session', {});
    if (res.status === 'success') {
      this.setSession(res.value);
      onLogin(res.value.id);
    } else {
      this.setSession(null);
    }
    this.isLoadingSession = false;
  }

  @action
  setNetworkState = (isOffline: boolean) => {
    this.isOffline = isOffline;
  }

  @action
  setPendingCount = (count: number) => {
    this.pendingCount = count;
  }

  @action
  setSession = (userInfo: UserInfoType | null) => {
    this.userInfo = userInfo ?? userInfoDefault;
    this.userId = userInfo?.login_name || '';
  }

  @action
  updateSettings = (newSettings : UserSettingsType) => {
    this.userSettings = { ...this.userSettings, ...newSettings };

    localStorage.setItem('userSettings', JSON.stringify(this.userSettings));
  }

  getIsLoggedIn = () => {
    return !!this.userId;
  }
}
