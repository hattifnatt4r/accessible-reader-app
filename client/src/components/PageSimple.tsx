import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import { flushOutbox, post } from '../utils/query';
import { onLogout } from '../utils/offline';
import { NavBackButton, NavModal } from './Nav';
import { Button } from './Button';
import { Icon } from './Icon';
import { ModalLogin } from '../containers/ModalLogin';
import './PageSimple.css';


export const PageSimple = observer((props : { className?: string, children: React.ReactNode, controls?: boolean }) => {
  const { children, className, controls } = props;

  const appStore = window.app;
  const isLoggedIn = appStore.getIsLoggedIn();
  
  async function handleLogout() {
    await flushOutbox();
    const res = await post('logout', {});
    if (res.status === 'offline') return;
    await onLogout();
    appStore.setSession(null);
  }

  const cl = {
    'page-simple': 1,
    'page-simple_w-controls': controls,
    [className || '']: !!className,
  };
  return (
    <div className={classNames(cl)}>
      <div className="page-simple__topbar">
        <div className="page-simple__topbar-in">
          <div className="about-link">
            <a href="https://github.com/hattifnatt4r/accessible-reader-app" target="_blank" rel="noreferrer">
              <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true" style={{ verticalAlign: '-0.125em' }}>
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
              </svg> GitHub
            </a>
          </div>
          {!isLoggedIn && (
            <div className='page-simple__logout'>
              <ModalLogin>
                <Button linkButton><Icon name="person" /> Sign In</Button>
              </ModalLogin>
            </div>
          )}
          {isLoggedIn && (
            <div className='page-simple__logout' onClick={handleLogout}>
              <Button linkButton><Icon name="logout" /> Sign Out </Button>
            </div>
          )}
        </div>
      </div>

      <div className="page-simple__main">
        <div className="page-simple__left">
          <div className="page-simple__content">
            {children}
          </div>

          <div className="page-simple__footer"></div>
        </div>
        {controls && (
          <div className="page-simple__controls">
            <NavBackButton />
            <NavModal />
          </div>
        )}
      </div>
    </div>
  );
});