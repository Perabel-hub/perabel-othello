import { randomUUID } from 'node:crypto';
import type { GameRoom } from '../../rooms/room.types.js';
import type { BoardState } from '../board/board.types.js';
type Command = {
    id?: unknown;
    moveNumber?: unknown;
    from?: unknown;
    to?: unknown;
    pass?: unknown;
    promotion?: unknown;
    action?: unknown;
};
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function othelloFlips(board: string[], to: number, side: number) {
    if (board[to])
        return [];
    const own = side ? 'w' : 'b', other = side ? 'b' : 'w', out: number[] = [];
    for (const [dx, dy] of directions) {
        let x = to % 8 + dx, y = Math.floor(to / 8) + dy;
        const line: number[] = [];
        while (x >= 0 && x < 8 && y >= 0 && y < 8 && board[y * 8 + x] === other) {
            line.push(y * 8 + x);
            x += dx;
            y += dy;
        }
        if (line.length && x >= 0 && x < 8 && y >= 0 && y < 8 && board[y * 8 + x] === own)
            out.push(...line);
    }
    return out;
}
export class OthelloEngine {
    start(room: GameRoom) {
        if (room.gameType !== 'othello' || room.players.length !== 2)
            throw new Error('2인 보드게임 설정을 확인해 주세요.');
        const type = room.gameType, width = 8, height = width;
        const g: BoardState = { id: randomUUID(), type, phase: 'playing', players: [...room.players], width, height, board: Array<string>(width * height).fill(''), moves: [], turnId: room.players[0], winnerId: null, result: '', startedAt: Date.now(), finishedAt: null, legalMoves: [], passes: 0, captures: [0, 0] };
        {
            g.board[27] = 'w';
            g.board[28] = 'b';
            g.board[35] = 'b';
            g.board[36] = 'w';
        }
        room.boardGame = g;
        this.refresh(g);
        return room;
    }
    private refresh(g: BoardState) {
        if (g.phase !== 'playing') {
            g.legalMoves = [];
            return;
        }
        const side = g.players.indexOf(g.turnId);
        g.legalMoves = g.board.flatMap((_, to) => othelloFlips(g.board, to, side).length ? [{ to }] : []);
    }
    private finish(g: BoardState, winner: string | null, result: string) {
        g.phase = 'finished';
        g.winnerId = winner;
        g.result = result;
        g.turnId = '';
        g.finishedAt = Date.now();
        g.legalMoves = [];
    }
    move(room: GameRoom, actor: string, data: Command) {
        const g = room.boardGame;
        if (!g || room.gameType !== g.type || room.status !== 'playing' || g.phase === 'finished' || data?.id !== g.id || !room.players.includes(actor) || !g.players.includes(actor))
            throw new Error('현재 대국의 참가자만 둘 수 있어요.');
        if (Object.keys(room.disconnected ?? {}).length)
            throw new Error('상대방의 재접속을 기다리고 있어요.');
        if (data.moveNumber !== g.moves.length)
            throw new Error('최신 대국 상태를 확인해 주세요.');
        if (g.turnId !== actor)
            throw new Error('내 차례에 둘 수 있어요.');
        const move = g.legalMoves.find(m => data.pass === true ? m.pass === true : !m.pass && m.to === data.to && (m.from === undefined || m.from === data.from) && (!m.promotion || m.promotion === (data.promotion ?? 'q')));
        if (!move)
            throw new Error('둘 수 없는 위치예요.');
        const side = g.players.indexOf(actor), other = 1 - side;
        {
            const flips = othelloFlips(g.board, move.to!, side);
            [move.to!, ...flips].forEach(i => g.board[i] = side ? 'w' : 'b');
        }
        g.moves.push(move);
        g.passes = move.pass ? g.passes + 1 : 0;
        g.turnId = g.players[other];
        this.refresh(g);
        if (g.phase === 'playing' && g.type === 'othello' && !g.legalMoves.length) {
            g.turnId = actor;
            this.refresh(g);
            if (!g.legalMoves.length) {
                g.score = [g.board.filter(p => p === 'b').length, g.board.filter(p => p === 'w').length];
                this.finish(g, g.score[0] === g.score[1] ? null : g.players[g.score[0] > g.score[1] ? 0 : 1], `대국 종료 · 흑 ${g.score[0]} : 백 ${g.score[1]}`);
            }
        }
        return room;
    }
    resign(room: GameRoom, actor: string, data: {
        id?: unknown;
    }) {
        const g = room.boardGame;
        if (!g || g.id !== data?.id || g.phase === 'finished' || !g.players.includes(actor) || !room.players.includes(actor))
            throw new Error('진행 중인 대국을 확인해 주세요.');
        this.finish(g, g.players.find(p => p !== actor) ?? null, '기권 · 상대 승리');
        return room;
    }
    leave(room: GameRoom, actor: string) {
        const g = room.boardGame;
        if (g && g.phase !== 'finished' && g.players.includes(actor))
            this.finish(g, g.players.find(p => p !== actor) ?? null, '상대방 퇴장 · 부전승');
    }
}
