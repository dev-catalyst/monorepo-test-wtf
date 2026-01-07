/* eslint-disable @typescript-eslint/no-explicit-any */
import { RefObject, useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { BetPayload, placeBetOnLeague } from '@/app/actions/live-league/common';
import {
  getJackpotBalance,
  getPlayerBalance,
  placeBet,
  sendGameResult,
  startGame,
} from '@/app/actions/mini-game/common';
import { gamePrefsStorage } from '@/lib/storage';
import { selectAuth } from '@/lib/store/auth/authSelector';
import {
  selectCashPlay,
  selectRoundId,
} from '@/lib/store/mini-game/miniGameSelector';
import {
  confirmedStart,
  receivedStart,
} from '@/lib/store/mini-game/miniGameSlice';
import { BetData } from '@/lib/types/game-data';
import { isAllowedIframeOrigin } from '@/lib/utils/dom-utils';

import { handleDeviceOrientationPermission } from './deviceOrientation';

interface IframeRequestMessage {
  type: string;
  data?: any;
}

function debugHandledEvents(type: string, data: unknown) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`>>> EVENT: type=${type}`, data);
  }
}

export const useIframeMessaging = (
  iframeRef: RefObject<HTMLIFrameElement>,
  merchantId: string,
  gameId: string,
  playerId: string,
  sessionId: string,
) => {
  const dispatch = useDispatch();

  const auth = useSelector(selectAuth);
  const cashPlay = useSelector(selectCashPlay);
  const roundId = useSelector(selectRoundId);

  // Can be added on miniGameState slice
  const isSTBSet = gamePrefsStorage.isShowTinyBetSet();
  const [amount, setAmount] = useState(isSTBSet ? 0.02 : 1);

  // Player balance state
  const [playerBalance, setPlayerBalance] = useState<number | null>(null);

  const postToIframe = useCallback(
    (msg: unknown) => {
      const win = iframeRef.current?.contentWindow;
      // Use the current window's origin as the target origin for security: window.location.origin;
      const targetOrigin = '*';
      console.log(
        '>>> POST TO IFRAME:',
        msg,
        'targetOrigin:',
        window.location.origin,
      );

      if (!win) return;
      return win.postMessage(msg, targetOrigin);
    },
    [iframeRef],
  );

  const createBetEvent = useCallback(
    async (betData: BetData) => {
      const gameData = await placeBet(
        merchantId,
        gameId,
        playerId,
        sessionId,
        betData,
      );
      return gameData;
    },
    [merchantId, gameId, playerId, sessionId],
  );
  const createLeagueBet = useCallback(
    async (betData: BetPayload) => {
      try {
        const gameData = await placeBetOnLeague(
          merchantId,
          gameId,
          playerId,
          sessionId,
          betData,
        );
        postToIframe({ type: 'PLACE_LEAGUE_BET_SUCCESS', data: gameData });
        return gameData;
      } catch (err) {
        postToIframe({ type: 'PLACE_LEAGUE_BET_ERROR', data: err });
      }
    },
    [merchantId, gameId, playerId, sessionId, postToIframe],
  );

  const fetchAndUpdateBalance = async (sessionId: string) => {
    const balance = await getPlayerBalance(sessionId);
    if (balance !== null) {
      setPlayerBalance(balance);
    }
  };

  // Fetch initial balance on mount
  useEffect(() => {
    fetchAndUpdateBalance(sessionId);
  }, [sessionId]);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent<IframeRequestMessage>) => {
      if (!isAllowedIframeOrigin(event.origin)) {
        const warnMsg = `Parent: Message blocked from untrusted origin: ${event.origin}`;
        console.warn(warnMsg);
        // return;
      }

      // TO DO: having a 'data' prop inside 'event.data' is not good, change it
      const { type, data } = event.data;

      switch (type) {
        case 'REQUEST_DEVICE_ORIENTATION_PERMISSION':
          debugHandledEvents(type, data);

          return handleDeviceOrientationPermission(iframeRef, origin);
        case 'REQ_GAME_TYPE':
          debugHandledEvents(type, data);

          return postToIframe({
            type: 'GAME_TYPE',
            data: cashPlay,
          });

        case 'GET_AUTH_USER':
          debugHandledEvents(type, data);

          return postToIframe({
            type: 'GET_AUTH_USER_SUCCESS',
            data: { walletAddress: auth.user.walletAddress },
          });

        case 'REQ_GAME_JACKPOT':
          debugHandledEvents(type, data);

          return postToIframe({
            type: 'GAME_JACKPOT',
            data: await getJackpotBalance(merchantId, gameId),
          });
        case 'GAME_AMOUNT': {
          const isSTBSet = gamePrefsStorage.isShowTinyBetSet();
          let gameAmount: number;
          if (isSTBSet) {
            gameAmount = 0.02;
          } else if (typeof data === 'number') {
            gameAmount = data;
          } else {
            gameAmount = 1;
          }

          debugHandledEvents(
            `${type} currentAmount=${amount} setAmount=${gameAmount}`,
            data,
          );

          return setAmount(gameAmount);
        }
        case 'SELECT_ANIMAL':
        case 'SELECT_MODE': {
          debugHandledEvents(type, data);
          const betType = typeof data === 'string' ? data : '';
          const gameData = await createBetEvent({
            betType,
            betAmount: amount,
          });
          if (gameData) {
            dispatch(
              receivedStart({
                betType,
                roundId: gameData.roundId,
              }),
            );

            // Fetch updated balance after successful bet placement
            fetchAndUpdateBalance(sessionId);

            return postToIframe({
              type: 'GAME_EVENT',
              data: {
                gameData: gameData,
              },
            });
          }
          return;
        }
        case 'GAME_START':
          debugHandledEvents(type, data);
          await startGame(merchantId, gameId, playerId, sessionId, roundId);
          dispatch(confirmedStart());

          return;

        case 'GAME_RESULT': {
          debugHandledEvents(type, data);
          const gameResult = await sendGameResult(
            merchantId,
            gameId,
            playerId,
            sessionId,
            roundId,
            data,
          );
          if (gameResult) {
            // Fetch updated balance after game settlement
            fetchAndUpdateBalance(sessionId);

            return postToIframe({
              type: 'GAME_PRIZE',
              data: gameResult.gamePrize || gameResult.eventResult,
            });
          }
          return;
        }
        case 'REQ_INFINITE_WTC_RACE':
          debugHandledEvents(type, data);

          return postToIframe({
            type: 'INFINITE_WTC_RACE',
            data: gamePrefsStorage.getIsInfiniteWtcRace(),
          });

        case 'PLACE_LEAGUE_BET': {
          debugHandledEvents(type, data);
          await createLeagueBet(data);

          // Fetch updated balance after successful league bet placement
          fetchAndUpdateBalance(sessionId);

          return;
        }

        default:
          console.log(`UNHANDLED MESSAGE EVENT: type=${type}`, data);
          return;
      }
    };

    window.addEventListener('message', handleMessage);

    return () => window.removeEventListener('message', handleMessage);
  }, [
    dispatch,
    cashPlay,
    roundId,
    iframeRef,
    setAmount,
    amount,
    createBetEvent,
    gameId,
    merchantId,
    postToIframe,
    sessionId,
    playerId,
    createLeagueBet,
    auth,
  ]);

  return { playerBalance };
};
