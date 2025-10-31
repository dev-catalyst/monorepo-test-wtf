'use client';

import { useRef } from 'react';
import { useSelector } from 'react-redux';

import {
  selectIsAuthenticated,
  selectUser,
} from '@/lib/store/auth/authSelector';
import { selectIsLoading } from '@/lib/store/mini-game/miniGameSelector';
import {
  selectGameId,
  selectMerchantId,
  selectPlayerId,
  selectSessionId,
  selectValidGameLaunch,
  selectValidLeagueLaunch,
} from '@/lib/store/query/querySelectors';
import {
  getBrowserPermissions,
  getGameUrl,
  isMiniGame,
  leaguesWidgetUrl,
} from '@/lib/types/game-type';

// TO DO - custom classes
// import clsx from 'clsx';
// import stl from './home.module.scss';

import Forbidden from '../forbidden/forbidden';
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

  const isAuthed = useSelector(selectIsAuthenticated);
  const user = useSelector(selectUser);

  const isLoading = useSelector(selectIsLoading);

  const isValidGameLaunch = useSelector(selectValidGameLaunch);
  const isValidLeagueLaunch = useSelector(selectValidLeagueLaunch);

  const loadMiniGame = isMiniGame(gameId);
  const leaguesUrl = leaguesWidgetUrl;
  const gameUrl = loadMiniGame ? getGameUrl(gameId) : '';

  useIframeMessaging(
    iFrameRef,
    merchantId,
    gameId.toString(),
    playerId,
    sessionId,
  );

  if (isValidGameLaunch) {
    if (gameUrl === '') {
      return <Forbidden reason="Game does not exist" />;
    } else {
      return (
        <div className="containerWrapper">
          {/* <GameBridge src={gameUrl}/>  */}
          <div>
            <iframe
              ref={iFrameRef}
              allow={getBrowserPermissions(gameId)}
              allowFullScreen
              src={gameUrl}
              title={`mini-game-frame`}
            />
          </div>
          {isLoading && (
            <div className="info">Please wait, making payout...</div>
          )}
        </div>
      );
    }
  } else if (isValidLeagueLaunch) {
    if (leaguesUrl === '') {
      return <Forbidden reason="Unable to find leagues" />;
    } else {
      const fullLeagueUrl = getLeagueUrl(leaguesUrl, merchantId, playerId);
      return (
        <div className="containerWrapper">
          <p>Auth Status: {isAuthed ? 'authenticated' : 'guest'}</p>
          {isAuthed && <p>User: {user?.name ?? user?.email ?? user?.id}</p>}
          <hr />
          <div>
            <iframe
              ref={iFrameRef}
              allowFullScreen
              src={fullLeagueUrl}
              title={`live-league-frame`}
            />
          </div>
        </div>
      );
    }
  } else {
    return <Forbidden reason="Sorry, we could not verify your access" />;
  }
}
