import { useCallback, useEffect, useRef, useState } from 'react';
import type { AlgorithmStep } from '../dsa/types';

export function useStepPlayback<TState>(
  initialSteps: AlgorithmStep<TState>[],
  initialSpeed: number,
  autoPlayOnRun: boolean,
  onStepAdvance?: () => void,
) {
  const [steps, setSteps] = useState<AlgorithmStep<TState>[]>(initialSteps);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(initialSpeed);

  const indexRef = useRef(0);
  indexRef.current = currentIndex;

  const onStepAdvanceRef = useRef(onStepAdvance);
  onStepAdvanceRef.current = onStepAdvance;

  useEffect(() => {
    setSpeed(initialSpeed);
  }, [initialSpeed]);

  const loadSteps = useCallback(
    (newSteps: AlgorithmStep<TState>[], autoPlay = autoPlayOnRun) => {
      indexRef.current = 0;
      setSteps(newSteps);
      setCurrentIndex(0);
      setIsPlaying(autoPlay && newSteps.length > 1);
    },
    [autoPlayOnRun],
  );

  const next = useCallback(() => {
    const prev = indexRef.current;
    if (prev < steps.length - 1) {
      const target = prev + 1;
      indexRef.current = target;
      setCurrentIndex(target);
      onStepAdvanceRef.current?.();
      if (target >= steps.length - 1) {
        setIsPlaying(false);
      }
    } else {
      setIsPlaying(false);
    }
  }, [steps.length]);

  const prev = useCallback(() => {
    setIsPlaying(false);
    const target = Math.max(0, indexRef.current - 1);
    indexRef.current = target;
    setCurrentIndex(target);
  }, []);

  const reset = useCallback(() => {
    setIsPlaying(false);
    indexRef.current = 0;
    setCurrentIndex(0);
  }, []);

  const play = useCallback(() => {
    if (steps.length <= 1) return;
    if (indexRef.current >= steps.length - 1) {
      indexRef.current = 0;
      setCurrentIndex(0);
    }
    setIsPlaying(true);
  }, [steps.length]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const seek = useCallback(
    (index: number) => {
      setIsPlaying(false);
      const target = Math.max(0, Math.min(index, steps.length - 1));
      indexRef.current = target;
      setCurrentIndex(target);
    },
    [steps.length],
  );

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(180, Math.round(950 / speed));
    const timer = window.setInterval(() => {
      const prevIdx = indexRef.current;
      if (prevIdx < steps.length - 1) {
        const target = prevIdx + 1;
        indexRef.current = target;
        setCurrentIndex(target);
        onStepAdvanceRef.current?.();
        if (target >= steps.length - 1) {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, steps.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (isPlaying) pause();
        else play();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        next();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key.toLowerCase() === 'r') {
        reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying, play, pause, next, prev, reset]);

  const currentStep = steps[Math.min(currentIndex, Math.max(0, steps.length - 1))] ?? steps[0];

  return {
    steps,
    currentIndex,
    currentStep,
    isPlaying,
    speed,
    setSpeed,
    loadSteps,
    play,
    pause,
    next,
    prev,
    reset,
    seek,
  };
}
