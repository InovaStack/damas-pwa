import { chooseBestMove, type Difficulty } from '../lib/ai.ts';
import type { GameState } from '../lib/engine.ts';

self.addEventListener(
  'message',
  (
    event: MessageEvent<{
      id: number;
      kind?: 'move' | 'hint';
      state: GameState;
      difficulty: Difficulty;
    }>
  ) => {
    const { id, kind = 'move', state, difficulty } = event.data;
    try {
      const move = chooseBestMove(state, difficulty);
      self.postMessage({ id, kind, move });
    } catch (err) {
      self.postMessage({
        id,
        kind,
        error: err instanceof Error ? err.message : 'AI error',
      });
    }
  }
);
