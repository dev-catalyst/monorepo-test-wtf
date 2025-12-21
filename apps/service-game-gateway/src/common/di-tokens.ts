export enum DIToken {
  DB_CONTEXT = 'DB_CONTEXT',
  EVENT_DISPATCHER = 'EVENT_DISPATCHER',
  MESSAGE_QUEUE_CLIENT = 'MESSAGE_QUEUE_CLIENT',
  MESSAGE_QUEUE_SERVICE = 'MESSAGE_QUEUE_SERVICE',
  HTTP_SERVICE = 'HTTP_SERVICE',
}

export enum DbContextToken {}

export enum ServiceToken {}

export enum QueryToken {
  AUTHENTICATE_SESSION = 'AUTHENTICATE_SESSION',
}

export enum CommandToken {
  PLAY_BET = 'PLAY_BET',
}
