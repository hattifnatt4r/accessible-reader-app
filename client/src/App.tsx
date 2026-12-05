import React from 'react';
import { observer } from 'mobx-react-lite';
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Loader } from './components/Loader';
import { Home } from './containers/Home';
import { Files } from './containers/Files';
import { Fileview } from './containers/Fileview';
import { Messages } from './containers/Messages';
import { About } from './containers/About';
import { UserSettings } from './containers/UserSettings';
import { AppNopage } from './containers/AppNopage'; 
import { AppStore } from './AppStore';
import { apiConfig } from './config';
import { ApiConfigType } from './consts/dataTypes';
import { startOfflineSync } from './utils/offline';
import { getNarrateSupported } from './utils/misc';
import { speakAll } from './utils/narrate';
import './App.css';


declare global {
  interface Window {
    app: {[key:string] : any};
    apiConfig: ApiConfigType,
  }
}
window.apiConfig = apiConfig;
window.app = new AppStore();
startOfflineSync();

const OfflineBadge = observer(() => {
  const { isOffline, pendingCount } = window.app;
  if (!isOffline && !pendingCount) return null;
  const text = [isOffline ? 'Offline' : '', pendingCount ? `${pendingCount} unsent` : ''].filter(Boolean).join(' · ');
  const narrate = () => { if (getNarrateSupported()) speakAll([text]); };
  return <div className="offline-badge" onClick={narrate}>{text}</div>;
});


export const App: React.FC = observer(() =>   {
  const appStore = window.app;

  if (appStore.isLoadingSession &&  window.location.pathname !== '/') {
    return <Loader />
  }
  return (
    <BrowserRouter>
      <div className="app" data-testid="app">
        <OfflineBadge />
        <Routes>
          <Route index element={<Home />} />
          <Route path="home" element={<Home />} />
          <Route path="files" element={<Files />} />
          <Route path="files/:fileID" element={<Fileview />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<UserSettings />} />
          <Route path="about" element={<About />} />
          <Route path="*" element={<AppNopage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
});
