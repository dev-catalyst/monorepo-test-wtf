'use client';

import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { useRouter } from 'next/navigation';

import PermissionBridgeProvider from '@/app/PermissionBridgeProvider';
import {
  selectIsAuthenticated,
  selectUser,
} from '@/lib/store/auth/authSelector';
import { selectIsLoading } from '@/lib/store/mini-game/miniGameSelector';
import {
  selectCurrencyCode,
  selectGameId,
  selectMerchantId,
  selectPlayerId,
  selectSessionId,
  selectShowDashboard,
  selectValidGameLaunch,
  selectValidLeagueLaunch,
} from '@/lib/store/query/querySelectors';
import {
  getBrowserPermissions,
  getGameUrl,
  isMiniGame,
  leaguesWidgetUrl,
} from '@/lib/types/game-type';
import { ErrorTypes, getErrorUrl } from '@/lib/utils/error-redirect';

import Header from '../Header';
// TO DO - custom classes
// import clsx from 'clsx';
// import stl from './home.module.scss';
import { useIframeMessaging } from './hooks/useGameIframeMessaging';

// TO DO - harden security for iFrame messaging on production phase
// import GameBridge from '@/app/GameBridge';

function getLeagueUrl(
  baseUrl: string,
  merchantId: string,
  playerId: string,
  authToken = '',
) {
  if (authToken !== '') {
    return `${baseUrl}?merchantId=${merchantId}&playerId=${playerId}&secret=myApiKey`;
  }

  return `${baseUrl}?merchantId=${merchantId}&playerId=${playerId}`;
}

export default function Home() {
  const router = useRouter();

  const iFrameRef = useRef<HTMLIFrameElement>(null);

  // TO DO, implement creator mode
  // const iframeUrl = (() => {
  //   if (gameId === GameID.WTC && router.query.creator) {
  //     return `${gameUrl}?creator=${router.query.creator}`
  //   }
  //   return gameUrl
  // })()

  const merchantId = useSelector(selectMerchantId);
  const playerId = useSelector(selectPlayerId);
  const gameId = useSelector(selectGameId);
  const sessionId = useSelector(selectSessionId);
  const currencyCode = useSelector(selectCurrencyCode);
  const showDashboard = useSelector(selectShowDashboard);

  const isAuthed = useSelector(selectIsAuthenticated);
  const user = useSelector(selectUser);

  const isLoading = useSelector(selectIsLoading);

  const isValidGameLaunch = useSelector(selectValidGameLaunch);
  const isValidLeagueLaunch = useSelector(selectValidLeagueLaunch);

  const loadMiniGame = isMiniGame(gameId);
  const leaguesUrl = leaguesWidgetUrl;
  const gameUrl = loadMiniGame ? getGameUrl(gameId) : '';

  if (!merchantId || !gameId || !playerId || !sessionId) {
    return <div>Loading</div>;
  }

  const { playerBalance } = useIframeMessaging(
    iFrameRef,
    merchantId,
    gameId?.toString(),
    playerId,
    sessionId,
  );

  const getIframeSrc = () => {
    if (isValidGameLaunch) return gameUrl;
    if (isValidLeagueLaunch) {
      return getLeagueUrl(leaguesUrl, merchantId, playerId);
    } else return '';
  };

  // Redirect to error page for game not found
  useEffect(() => {
    if (isValidGameLaunch && gameUrl === '') {
      router.push(getErrorUrl({ type: ErrorTypes.GAME_NOT_FOUND }));
    }
  }, [isValidGameLaunch, gameUrl, router]);

  // Redirect to error page for leagues not found
  useEffect(() => {
    if (isValidLeagueLaunch && leaguesUrl === '') {
      router.push(
        getErrorUrl({
          type: ErrorTypes.GAME_NOT_FOUND,
          message: 'Unable to find leagues',
        }),
      );
    }
  }, [isValidLeagueLaunch, leaguesUrl, router]);

  // Redirect to error page for invalid access
  useEffect(() => {
    if (!isValidGameLaunch && !isValidLeagueLaunch) {
      router.push(getErrorUrl({ type: ErrorTypes.ACCESS_DENIED }));
    }
  }, [isValidGameLaunch, isValidLeagueLaunch, router]);

  // Will redirect via useEffect
  if (!isValidGameLaunch && !isValidLeagueLaunch) return null;
  if (isValidGameLaunch && gameUrl === '') return null;
  if (isValidLeagueLaunch && leaguesUrl === '') return null;

  return (
    <PermissionBridgeProvider
      onDenied={(perm, reason) => alert(`${perm} denied: ${reason}`)}
    >
      <div className="containerWrapper">
        {/* Balance Header Overlay */}

        {!!showDashboard && (
          <Header balance={playerBalance} currencyCode={currencyCode} />
        )}
        <p>Auth Status: {isAuthed ? 'authenticated' : 'guest'}</p>
        {isAuthed && <p>User: {user?.name ?? user?.email ?? user?.id}</p>}
        <hr />

        <div>
          <iframe
            ref={iFrameRef}
            allow={getBrowserPermissions(gameId)
              .map((f) => `${f} 'src'`)
              .join('; ')}
            allowFullScreen
            src={getIframeSrc()}
            title={`wtf-game-frame`}
          />
        </div>
        {isLoading && <div className="info">Please wait, making payout...</div>}
      </div>
    </PermissionBridgeProvider>
  );
}
