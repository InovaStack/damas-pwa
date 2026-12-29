import { chooseBestMove, type Difficulty } from '../lib/ai.ts';
import type { GameState } from '../lib/engine.ts';

self.addEventListener(
  'message',
  (event: MessageEvent<{ id: number; state: GameState; difficulty: Difficulty }>) => {
    const { id, state, difficulty } = event.data;
    try {
      const move = chooseBestMove(state, difficulty);
      self.postMessage({ id, move });
    } catch (err) {
      self.postMessage({
        id,
        error: err instanceof Error ? err.message : 'AI error',
      });
    }
  }
);
