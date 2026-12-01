'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type AutosaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

interface UseCmsAutosaveOptions<T> {
  /** Current draft. Compared by JSON, so a new object per render is fine. */
  value: T;
  save: (value: T) => Promise<void>;
  enabled?: boolean;
  delayMs?: number;
}

interface UseCmsAutosaveResult {
  status: AutosaveStatus;
  lastSavedAt: Date | null;
  error: string | null;
  /** Save immediately (used by the manual Save button). */
  saveNow: () => Promise<void>;
  /** Mark the current draft as already persisted (after a manual save). */
  markClean: () => void;
}

/**
 * Autosave for the CMS editors.
 *
 * - Waits `delayMs` after the last change, so nothing is written while the
 *   user is still typing.
 * - Compares the draft by JSON against the last saved snapshot; a request in
 *   flight is never restarted, and edits made during a save are queued (the
 *   draft itself is never replaced by the server response).
 */
export function useCmsAutosave<T>({
  value,
  save,
  enabled = true,
  delayMs = 1500,
}: UseCmsAutosaveOptions<T>): UseCmsAutosaveResult {
  const serialized = JSON.stringify(value ?? null);

  const serializedRef = useRef(serialized);
  const savedRef = useRef(serialized);
  const saveRef = useRef(save);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const timerRef = useRef<number | null>(null);
  const runSaveRef = useRef<() => void>(() => undefined);
  const scheduleRef = useRef<() => void>(() => undefined);

  const [status, setStatus] = useState<AutosaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  serializedRef.current = serialized;
  saveRef.current = save;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const runSave = useCallback(async () => {
    if (inFlightRef.current) return;
    const target = serializedRef.current;
    if (target === savedRef.current) {
      setStatus((prev) => (prev === 'saving' ? prev : 'saved'));
      return;
    }

    inFlightRef.current = true;
    setStatus('saving');
    setError(null);
    try {
      await saveRef.current(JSON.parse(target) as T);
      savedRef.current = target;
      if (!mountedRef.current) return;
      setLastSavedAt(new Date());
      if (serializedRef.current === target) {
        setStatus('saved');
      } else {
        // The draft changed while the request was in flight: keep it dirty and
        // schedule another pass instead of applying the server response.
        setStatus('dirty');
        scheduleRef.current();
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err.message : 'Autosave failed');
      setStatus('error');
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const schedule = useCallback(() => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      runSaveRef.current();
    }, delayMs);
  }, [clearTimer, delayMs]);

  useEffect(() => {
    runSaveRef.current = () => void runSave();
  }, [runSave]);

  useEffect(() => {
    scheduleRef.current = schedule;
  }, [schedule]);

  useEffect(() => {
    if (!enabled) {
      clearTimer();
      return;
    }
    if (serialized === savedRef.current) return;
    setStatus((prev) => (prev === 'saving' ? prev : 'dirty'));
    schedule();
    return clearTimer;
  }, [serialized, enabled, schedule, clearTimer]);

  useEffect(
    () => () => {
      mountedRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const saveNow = useCallback(async () => {
    clearTimer();
    await runSave();
  }, [clearTimer, runSave]);

  const markClean = useCallback(() => {
    clearTimer();
    savedRef.current = serializedRef.current;
    setStatus('saved');
    setLastSavedAt(new Date());
    setError(null);
  }, [clearTimer]);

  return { status, lastSavedAt, error, saveNow, markClean };
}
