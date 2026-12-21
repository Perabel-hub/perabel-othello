import type { GameType } from '../othello/game.types.js';
import type { BoardState } from '../othello/board.types.js';

export interface GameRoom {
  id: string;
  roomCode: string;
  name: string;
  hostId: string;
  maxPlayer: number;
  memberProfiles?: Record<string, { name: string; photo: string }>;
  chat: {
    id: string;
    playerId: string;
    text: string;
    sentAt: number;
    clientMessageId?: string;
  }[];
  players: string[];
  spectatorIds: string[];
  status: 'watting' | 'playing';
  readyPlayerIds: string[];
  gameType: GameType;
  boardGame?: BoardState | null;
  returnedIds?: string[];
  hasPassword?: boolean;
  disconnected?: Record<string, number>;
}
