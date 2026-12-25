import { onBeforeUnmount, onMounted } from 'vue';

const MAX_FRAME_SECONDS = 0.1;

export const useGameLoop = onFrame => {
  let frameId = null;
  let lastTime = null;
  let frameFailed = false;

  const frame = async now => {
    if (frameId === null) {
      return;
    }
    const previous = lastTime;
    lastTime = now;
    try {
      if (previous !== null) {
        const seconds = (now - previous) / 1000;
        await onFrame(Math.min(seconds, MAX_FRAME_SECONDS));
        frameFailed = false;
      }
    } catch (error) {
      if (!frameFailed) {
        console.error('Ошибка обновления игрового кадра', error);
      }
      frameFailed = true;
    } finally {
      if (frameId !== null) {
        frameId = requestAnimationFrame(frame);
      }
    }
  };

  onMounted(() => {
    frameId = requestAnimationFrame(frame);
  });

  onBeforeUnmount(() => {
    cancelAnimationFrame(frameId);
    frameId = null;
  });
};
