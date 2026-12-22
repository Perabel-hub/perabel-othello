import type { RoomBase } from '@perabel-hub/game-core';
import type { GameType } from '../othello/game.types.js';
import type { BoardState } from '../othello/board.types.js';

export interface GameRoom extends RoomBase<GameType> {
  boardGame?: BoardState | null;
}
