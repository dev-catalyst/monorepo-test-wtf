import GameScreenPixi from './LegacyFlushGame';
import { NotificationArea } from './notification-area';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';

export function FlushGame() {
  return (
    <div className="relative w-full h-full">
      <NotificationArea />
      <SettingsSidebar />
      <GameScreenPixi />
    </div>
  );
}
