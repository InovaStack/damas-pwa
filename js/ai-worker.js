import { chooseBestMove } from './ai.js';

self.addEventListener('message', (event) => {
  const { id, state, difficulty } = event.data;
  try {
    const move = chooseBestMove(state, difficulty);
    self.postMessage({ id, move });
  } catch (err) {
    self.postMessage({ id, error: err?.message || 'AI error' });
  }
});
