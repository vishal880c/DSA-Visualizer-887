import type {
  AlgorithmStep,
  HashCollisionMode,
  HashEntry,
  HashStepState,
  HashStructureMode,
} from './types';

let hashEntryUid = 1;

export function computeHash(key: string, capacity: number): number {
  const num = Number(key.trim());
  if (Number.isInteger(num)) {
    return ((num % capacity) + capacity) % capacity;
  }
  let sum = 0;
  for (let i = 0; i < key.length; i++) {
    sum = (sum * 31 + key.charCodeAt(i)) % capacity;
  }
  return Math.abs(sum) % capacity;
}

export function createInitialHashState(
  structureMode: HashStructureMode,
  collisionMode: HashCollisionMode,
  capacity = 7,
): HashStepState {
  const buckets: HashEntry[][] = Array.from({ length: capacity }, () => []);
  const probingSlots: (HashEntry | 'TOMBSTONE' | null)[] = Array.from({ length: capacity }, () => null);

  const seedPairs: [string, number | null][] =
    structureMode === 'hashmap'
      ? [
          ['15', 100],
          ['22', 200],
          ['9', 300],
          ['4', 400],
        ]
      : [
          ['15', null],
          ['22', null],
          ['9', null],
          ['4', null],
        ];

  for (const [k, v] of seedPairs) {
    const h = computeHash(k, capacity);
    const entry: HashEntry = { id: `he-${hashEntryUid++}`, key: k, value: v, hash: h };
    buckets[h].push(entry);

    let idx = h;
    while (probingSlots[idx] !== null) {
      idx = (idx + 1) % capacity;
    }
    probingSlots[idx] = entry;
  }

  return {
    structureMode,
    collisionMode,
    capacity,
    buckets,
    probingSlots,
    activeBucket: null,
    activeEntryId: null,
    foundEntryId: null,
    probedIndices: [],
    lastHashFormula: `hash(k) = k % ${capacity}`,
  };
}

function cloneHashState(state: HashStepState): HashStepState {
  return {
    ...state,
    buckets: state.buckets.map((b) => b.map((e) => ({ ...e }))),
    probingSlots: state.probingSlots.map((s) => (s && s !== 'TOMBSTONE' ? { ...s } : s)),
    probedIndices: [...state.probedIndices],
  };
}

export function countEntries(state: HashStepState): number {
  if (state.collisionMode === 'chaining') {
    return state.buckets.reduce((acc, b) => acc + b.length, 0);
  }
  return state.probingSlots.filter((s) => s !== null && s !== 'TOMBSTONE').length;
}

export function makeHashIdleStep(state: HashStepState): AlgorithmStep<HashStepState> {
  const n = countEntries(state);
  const lf = (n / state.capacity).toFixed(2);
  return {
    id: 0,
    description: `${state.structureMode === 'hashmap' ? 'HashMap' : 'HashSet'} ready (${state.collisionMode === 'chaining' ? 'Separate Chaining' : 'Linear Probing'}, ${n}/${state.capacity} entries, α=${lf}).`,
    state,
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `${n} entries · Load factor α = ${lf}`,
    tone: 'idle',
    variables: {
      capacity: state.capacity,
      entries: n,
      loadFactor: lf,
    },
  };
}

export function buildHashPutSteps(
  currentState: HashStepState,
  rawKey: string,
  val: number | null,
): AlgorithmStep<HashStepState>[] {
  const key = rawKey.trim();
  const capacity = currentState.capacity;
  const h = computeHash(key, capacity);
  const formula = Number.isInteger(Number(key))
    ? `hash("${key}") = ${key} % ${capacity} = ${h}`
    : `hash("${key}") = polyHash("${key}") % ${capacity} = ${h}`;

  const steps: AlgorithmStep<HashStepState>[] = [];
  let sid = 0;

  const s0 = cloneHashState(currentState);
  s0.activeBucket = h;
  s0.activeEntryId = null;
  s0.foundEntryId = null;
  s0.probedIndices = [h];
  s0.lastHashFormula = formula;
  steps.push({
    id: sid++,
    description: `Compute ${formula}. Inspect bucket ${h}.`,
    state: s0,
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: formula,
    tone: 'active',
    variables: { key, bucket: h, mode: currentState.collisionMode },
  });

  if (currentState.collisionMode === 'chaining') {
    const bucket = s0.buckets[h];
    const existingIdx = bucket.findIndex((e) => e.key === key);

    if (bucket.length > 0 && existingIdx === -1) {
      steps.push({
        id: sid++,
        description: `Collision at bucket ${h} (already holds ${bucket.length} node${bucket.length > 1 ? 's' : ''})! Walk chain to check duplicates.`,
        state: cloneHashState(s0),
        activeLineJava: 4,
        activeLinePython: 4,
        stateSummary: `Collision at bucket ${h}`,
        tone: 'compare',
        variables: { bucket: h, chainLength: bucket.length },
      });
    }

    const s1 = cloneHashState(s0);
    if (existingIdx !== -1) {
      s1.buckets[h][existingIdx] = {
        ...s1.buckets[h][existingIdx],
        value: currentState.structureMode === 'hashmap' ? val : null,
      };
      s1.foundEntryId = s1.buckets[h][existingIdx].id;
      steps.push({
        id: sid++,
        description:
          currentState.structureMode === 'hashmap'
            ? `Key "${key}" exists in bucket ${h} — updated value to ${val}.`
            : `Key "${key}" already present in HashSet bucket ${h}; set invariant preserved.`,
        state: s1,
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: `Updated "${key}" in bucket ${h}`,
        tone: 'found',
        variables: { key, bucket: h, loadFactor: (countEntries(s1) / capacity).toFixed(2) },
      });
    } else {
      const entry: HashEntry = {
        id: `he-${hashEntryUid++}`,
        key,
        value: currentState.structureMode === 'hashmap' ? val : null,
        hash: h,
      };
      s1.buckets[h].push(entry);
      s1.activeEntryId = entry.id;
      steps.push({
        id: sid++,
        description: `Appended ${currentState.structureMode === 'hashmap' ? `(${key} → ${val})` : `"${key}"`} to chain at bucket ${h}.`,
        state: s1,
        activeLineJava: 8,
        activeLinePython: 8,
        stateSummary: `Inserted at bucket ${h} · α=${(countEntries(s1) / capacity).toFixed(2)}`,
        tone: 'insert',
        variables: { key, bucket: h, chainLength: s1.buckets[h].length },
      });
    }
    return steps;
  }

  // Linear Probing
  const sWork = cloneHashState(s0);
  let idx = h;
  let firstTombstone = -1;
  for (let probe = 0; probe < capacity; probe++) {
    const slot = sWork.probingSlots[idx];
    const sCheck = cloneHashState(sWork);
    sCheck.activeBucket = idx;
    sCheck.probedIndices = [...sWork.probedIndices, idx];

    if (slot === null) {
      const targetIdx = firstTombstone !== -1 ? firstTombstone : idx;
      const entry: HashEntry = {
        id: `he-${hashEntryUid++}`,
        key,
        value: currentState.structureMode === 'hashmap' ? val : null,
        hash: h,
      };
      sCheck.probingSlots[targetIdx] = entry;
      sCheck.activeBucket = targetIdx;
      sCheck.activeEntryId = entry.id;
      steps.push({
        id: sid++,
        description: `Empty slot found at index ${targetIdx} after ${probe + 1} probe(s). Inserted "${key}".`,
        state: sCheck,
        activeLineJava: 8,
        activeLinePython: 8,
        stateSummary: `Inserted "${key}" at slot ${targetIdx}`,
        tone: 'insert',
        variables: { key, hash: h, slot: targetIdx, probes: probe + 1 },
      });
      return steps;
    }

    if (slot === 'TOMBSTONE') {
      if (firstTombstone === -1) firstTombstone = idx;
      steps.push({
        id: sid++,
        description: `Slot ${idx} is a TOMBSTONE; remember slot and continue probing.`,
        state: sCheck,
        activeLineJava: 4,
        activeLinePython: 4,
        stateSummary: `Tombstone at slot ${idx}`,
        tone: 'compare',
        variables: { probeIndex: idx },
      });
    } else if (slot.key === key) {
      sCheck.probingSlots[idx] = {
        ...slot,
        value: currentState.structureMode === 'hashmap' ? val : null,
      };
      sCheck.foundEntryId = slot.id;
      steps.push({
        id: sid++,
        description: `Found existing key "${key}" at slot ${idx}. Updated entry.`,
        state: sCheck,
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: `Updated "${key}" at slot ${idx}`,
        tone: 'found',
        variables: { key, slot: idx },
      });
      return steps;
    } else {
      steps.push({
        id: sid++,
        description: `Slot ${idx} occupied by "${slot.key}" — probe next slot ${(idx + 1) % capacity}.`,
        state: sCheck,
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Collision at slot ${idx}`,
        tone: 'compare',
        variables: { occupiedBy: slot.key, nextSlot: (idx + 1) % capacity },
      });
    }
    sWork.probedIndices = [...sWork.probedIndices, idx];
    idx = (idx + 1) % capacity;
  }

  steps.push({
    id: sid++,
    description: `Hash table is full (${capacity}/${capacity}) — rehash required before inserting "${key}".`,
    state: cloneHashState(sWork),
    activeLineJava: 9,
    activeLinePython: 9,
    stateSummary: 'Table Full (Rehash needed)',
    tone: 'delete',
    variables: { capacity, entries: capacity },
  });
  return steps;
}

export function buildHashGetSteps(
  currentState: HashStepState,
  rawKey: string,
): AlgorithmStep<HashStepState>[] {
  const key = rawKey.trim();
  const capacity = currentState.capacity;
  const h = computeHash(key, capacity);
  const formula = `hash("${key}") = ${h}`;
  const steps: AlgorithmStep<HashStepState>[] = [];
  let sid = 0;

  const s0 = cloneHashState(currentState);
  s0.activeBucket = h;
  s0.activeEntryId = null;
  s0.foundEntryId = null;
  s0.probedIndices = [h];
  s0.lastHashFormula = formula;

  steps.push({
    id: sid++,
    description: `Compute ${formula}. Jump directly to bucket ${h}.`,
    state: s0,
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: formula,
    tone: 'active',
    variables: { key, bucket: h },
  });

  if (currentState.collisionMode === 'chaining') {
    const chain = s0.buckets[h];
    for (let i = 0; i < chain.length; i++) {
      const item = chain[i];
      const sCheck = cloneHashState(s0);
      sCheck.activeEntryId = item.id;
      if (item.key === key) {
        sCheck.foundEntryId = item.id;
        steps.push({
          id: sid++,
          description:
            currentState.structureMode === 'hashmap'
              ? `Found key "${key}" at bucket ${h} chain index ${i} → value = ${item.value}.`
              : `Key "${key}" is PRESENT in HashSet (bucket ${h}).`,
          state: sCheck,
          activeLineJava: 5,
          activeLinePython: 5,
          stateSummary: `Found "${key}" in bucket ${h}`,
          tone: 'found',
          variables: { key, bucket: h, value: item.value ?? 'present' },
        });
        return steps;
      }
      steps.push({
        id: sid++,
        description: `Compare chain node "${item.key}" != "${key}", follow next pointer.`,
        state: sCheck,
        activeLineJava: 4,
        activeLinePython: 4,
        stateSummary: `Checked "${item.key}" in bucket ${h}`,
        tone: 'compare',
        variables: { checking: item.key, bucket: h },
      });
    }
    steps.push({
      id: sid++,
      description: `Reached end of bucket ${h} chain — key "${key}" not found.`,
      state: cloneHashState(s0),
      activeLineJava: 7,
      activeLinePython: 7,
      stateSummary: `"${key}" not found`,
      tone: 'delete',
      variables: { key, result: 'Not Found' },
    });
    return steps;
  }

  // Linear Probing search
  let idx = h;
  const probed: number[] = [];
  for (let probe = 0; probe < capacity; probe++) {
    probed.push(idx);
    const slot = currentState.probingSlots[idx];
    const sCheck = cloneHashState(s0);
    sCheck.activeBucket = idx;
    sCheck.probedIndices = [...probed];
    if (slot === null) {
      steps.push({
        id: sid++,
        description: `Hit empty slot ${idx} — key "${key}" does not exist.`,
        state: sCheck,
        activeLineJava: 7,
        activeLinePython: 7,
        stateSummary: `"${key}" not found`,
        tone: 'delete',
        variables: { key, slot: idx, result: 'Not Found' },
      });
      return steps;
    }
    if (slot !== 'TOMBSTONE' && slot.key === key) {
      sCheck.foundEntryId = slot.id;
      steps.push({
        id: sid++,
        description: `Found "${key}" at slot ${idx} (${probe + 1} probe(s)).`,
        state: sCheck,
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Found "${key}" at slot ${idx}`,
        tone: 'found',
        variables: { key, slot: idx, value: slot.value ?? 'present' },
      });
      return steps;
    }
    steps.push({
      id: sid++,
      description: `Slot ${idx} holds ${slot === 'TOMBSTONE' ? 'TOMBSTONE' : `"${slot.key}"`} — advance probe.`,
      state: sCheck,
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: `Probing slot ${idx}`,
      tone: 'compare',
      variables: { slot: idx },
    });
    idx = (idx + 1) % capacity;
  }

  return steps;
}

export function buildHashDeleteSteps(
  currentState: HashStepState,
  rawKey: string,
): AlgorithmStep<HashStepState>[] {
  const key = rawKey.trim();
  const capacity = currentState.capacity;
  const h = computeHash(key, capacity);
  const steps: AlgorithmStep<HashStepState>[] = [];
  let sid = 0;

  const s0 = cloneHashState(currentState);
  s0.activeBucket = h;
  s0.probedIndices = [h];
  s0.lastHashFormula = `hash("${key}") = ${h}`;

  steps.push({
    id: sid++,
    description: `Hash key "${key}" to bucket ${h} to locate and delete it.`,
    state: s0,
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `Searching bucket ${h} to delete "${key}"`,
    tone: 'active',
    variables: { key, bucket: h },
  });

  if (currentState.collisionMode === 'chaining') {
    const s1 = cloneHashState(s0);
    const idx = s1.buckets[h].findIndex((e) => e.key === key);
    if (idx === -1) {
      steps.push({
        id: sid++,
        description: `Key "${key}" not present in bucket ${h}; nothing removed.`,
        state: s1,
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: `"${key}" not found`,
        tone: 'delete',
        variables: { key, removed: 'false' },
      });
    } else {
      s1.buckets[h].splice(idx, 1);
      steps.push({
        id: sid++,
        description: `Unlinked "${key}" from bucket ${h} chain.`,
        state: s1,
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Removed "${key}" from bucket ${h}`,
        tone: 'found',
        variables: { key, bucket: h, removed: 'true' },
      });
    }
    return steps;
  }

  let idx = h;
  const probed: number[] = [];
  for (let probe = 0; probe < capacity; probe++) {
    probed.push(idx);
    const slot = currentState.probingSlots[idx];
    const sNext = cloneHashState(s0);
    sNext.activeBucket = idx;
    sNext.probedIndices = [...probed];

    if (slot === null) {
      steps.push({
        id: sid++,
        description: `Empty slot ${idx} encountered — "${key}" not found.`,
        state: sNext,
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: `"${key}" not found`,
        tone: 'delete',
        variables: { key, removed: 'false' },
      });
      return steps;
    }
    if (slot !== 'TOMBSTONE' && slot.key === key) {
      sNext.probingSlots[idx] = 'TOMBSTONE';
      steps.push({
        id: sid++,
        description: `Deleted "${key}" at slot ${idx} and placed a TOMBSTONE marker so probe chains stay intact.`,
        state: sNext,
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Deleted "${key}" (TOMBSTONE at ${idx})`,
        tone: 'found',
        variables: { key, slot: idx, tombstone: 'true' },
      });
      return steps;
    }
    idx = (idx + 1) % capacity;
  }

  return steps;
}
