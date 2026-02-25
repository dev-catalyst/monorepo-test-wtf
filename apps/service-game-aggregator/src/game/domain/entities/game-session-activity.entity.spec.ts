import { GameSessionActivityType } from '../enums/game-session-activity.enum';
import { GameSessionActivity } from './game-session-activity.entity';

describe('GameSessionActivity', () => {
  const baseProps = {
    gameSessionActivityId: 'activity-1',
    sessionId: 'session-1',
    activity: GameSessionActivityType.CREATED,
    details: { key: 'value' },
    ipAddress: '192.168.1.1',
    userAgent: 'Mozilla/5.0',
  };

  it('creates an activity with all properties', () => {
    const activity = new GameSessionActivity(baseProps);

    expect(activity.gameSessionActivityId).toBe('activity-1');
    expect(activity.sessionId).toBe('session-1');
    expect(activity.activity).toBe(GameSessionActivityType.CREATED);
    expect(activity.details).toEqual({ key: 'value' });
    expect(activity.ipAddress).toBe('192.168.1.1');
    expect(activity.userAgent).toBe('Mozilla/5.0');
  });

  it('does not assign gameSessionActivityId when not provided', () => {
    const { gameSessionActivityId, ...props } = baseProps;
    const activity = new GameSessionActivity(props);

    expect(activity.gameSessionActivityId).toBeUndefined();
  });

  it('handles optional fields as undefined', () => {
    const activity = new GameSessionActivity({
      sessionId: 'session-1',
      activity: GameSessionActivityType.BET_PLACED,
    });

    expect(activity.details).toBeUndefined();
    expect(activity.ipAddress).toBeUndefined();
    expect(activity.userAgent).toBeUndefined();
  });
});
