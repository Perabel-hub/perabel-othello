import { createBoardExecutor } from '@perabel-hub/game-core';
import { OthelloEngine } from '../othello/othello.engine.js';

export const execute = createBoardExecutor('othello', new OthelloEngine());
