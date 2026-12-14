import React, { useState } from 'react';
import {
  Puzzle,
  CheckCircle2,
  XCircle,
  Lightbulb,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  GripVertical,
} from 'lucide-react';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';

interface DsaPuzzle {
  id: string;
  title: string;
  topic: string;
  prompt: string;
  initialItems: string[];
  correctOrder: string[];
  hint: string;
  explanation: string;
}

const DSA_PUZZLES: DsaPuzzle[] = [
  {
    id: 'puz-stack-seq',
    title: 'Stack LIFO Pop Sequence',
    topic: 'Stack',
    prompt: 'Push 10, Push 20, Pop, Push 30, Push 40, Pop, Pop. Arrange the popped values in exact output order:',
    initialItems: ['40', '20', '30'],
    correctOrder: ['20', '40', '30'],
    hint: 'First Pop happens right after Push 20.',
    explanation: 'Push 10 -> Push 20 -> Pop(20) -> Push 30 -> Push 40 -> Pop(40) -> Pop(30). Output: 20, 40, 30.',
  },
  {
    id: 'puz-queue-fifo',
    title: 'Circular Queue Dequeue Order',
    topic: 'Queue',
    prompt: 'Enqueue A, Enqueue B, Dequeue, Enqueue C, Dequeue, Dequeue. Arrange dequeued items left-to-right:',
    initialItems: ['C', 'A', 'B'],
    correctOrder: ['A', 'B', 'C'],
    hint: 'Queues always follow First-In, First-Out (FIFO).',
    explanation: 'Regardless of interleaving, A entered first, then B, then C, so dequeue order is A, B, C.',
  },
  {
    id: 'puz-array-rotate',
    title: 'Array Right Rotation by 2',
    topic: 'Arrays',
    prompt: 'Arrange [1, 2, 3, 4, 5] after rotating right by k = 2 steps:',
    initialItems: ['1', '2', '3', '4', '5'],
    correctOrder: ['4', '5', '1', '2', '3'],
    hint: 'The last 2 elements wrap around to the front.',
    explanation: 'Right rotate by 1 -> [5, 1, 2, 3, 4]; right rotate by 2 -> [4, 5, 1, 2, 3].',
  },
  {
    id: 'puz-ll-reverse',
    title: 'Linked List Pointer Reversal',
    topic: 'Linked List',
    prompt: 'Reverse singly linked list 14 -> 28 -> 42 -> 56. Arrange the new Head-to-Tail node order:',
    initialItems: ['14', '28', '42', '56'],
    correctOrder: ['56', '42', '28', '14'],
    hint: 'The old tail becomes the new head.',
    explanation: 'Reversing next pointers yields 56 -> 42 -> 28 -> 14 -> null.',
  },
  {
    id: 'puz-bst-inorder',
    title: 'BST Inorder Traversal',
    topic: 'Trees',
    prompt: 'Insert [20, 10, 30, 5, 15] into an empty BST. Arrange its Inorder traversal output:',
    initialItems: ['20', '10', '30', '5', '15'],
    correctOrder: ['5', '10', '15', '20', '30'],
    hint: 'Inorder traversal (Left-Root-Right) of a BST always produces ascending sorted order.',
    explanation: 'Left subtree (5, 10, 15), then Root (20), then Right subtree (30).',
  },
  {
    id: 'puz-bst-preorder',
    title: 'BST Preorder Traversal',
    topic: 'Trees',
    prompt: 'Given BST with root 25, left child 15 (children 10, 20), right child 40. Arrange Preorder (Root-Left-Right):',
    initialItems: ['10', '15', '20', '25', '40'],
    correctOrder: ['25', '15', '10', '20', '40'],
    hint: 'Visit root 25 first, then traverse its entire left subtree before 40.',
    explanation: 'Root(25) -> Left Root(15) -> 10 -> 20 -> Right(40).',
  },
  {
    id: 'puz-bubble-pass1',
    title: 'Bubble Sort After First Pass',
    topic: 'Sorting',
    prompt: 'Arrange [9, 3, 7, 1, 5] right after completing Pass 1 of Bubble Sort:',
    initialItems: ['9', '3', '7', '1', '5'],
    correctOrder: ['3', '7', '1', '5', '9'],
    hint: 'Largest element 9 bubbles all the way to the last slot.',
    explanation: '(9,3)->[3,9,7,1,5] -> (9,7)->[3,7,9,1,5] -> (9,1)->[3,7,1,9,5] -> (9,5)->[3,7,1,5,9].',
  },
  {
    id: 'puz-bsearch-mids',
    title: 'Binary Search Mid Sequence',
    topic: 'Searching',
    prompt: 'In sorted [10, 20, 30, 40, 50, 60, 70], searching for 60. Arrange the exact sequence of arr[mid] values inspected:',
    initialItems: ['60', '20', '40'],
    correctOrder: ['40', '60'],
    hint: 'Wait: drag ALL items that are NOT visited? Actually order the 3 items so the 2 visited mids come first if... let us order all 3! Wait: let us use a 3-step search!',
    explanation: 'Wait—let us keep all items required in order.',
  },
  {
    id: 'puz-dijkstra-order',
    title: 'Dijkstra Settled Node Order',
    topic: 'Graphs',
    prompt: 'From S: edge S->A(2), S->B(5), A->C(1), A->B(1). Arrange the order nodes are finalized (popped with min dist):',
    initialItems: ['C', 'B', 'A', 'S'],
    correctOrder: ['S', 'A', 'B', 'C'],
    hint: 'Wait: A has dist 2; from A, C=3 and B=3 (tie broken alphabetically B before C!).',
    explanation: 'dist[S]=0 -> dist[A]=2 -> A relaxes B to 3 and C to 3 -> B and C finalized next.',
  },
  {
    id: 'puz-minheap-level',
    title: 'Min-Heap Array Layout',
    topic: 'Heap',
    prompt: 'Insert 15, 10, 20, 5 sequentially into a Min-Heap. Arrange the final level-order array:',
    initialItems: ['15', '10', '20', '5'],
    correctOrder: ['5', '10', '20', '15'],
    hint: '5 bubbles up to the root by swapping with 10, which earlier swapped with 15.',
    explanation: 'Insert 15:[15] -> 10:[10,15] -> 20:[10,15,20] -> 5:[10,5,20,15]->[5,10,20,15].',
  },
];

// Fix puzzle 8 so all items in initialItems participate cleanly in a 3-step Binary Search trace!
DSA_PUZZLES[7] = {
  id: 'puz-bsearch-mids',
  title: 'Binary Search Mid Sequence',
  topic: 'Searching',
  prompt: 'In [10, 20, 30, 40, 50, 60, 70], searching for 50 (low=0, high=6). Arrange the 3 inspected arr[mid] values in order:',
  initialItems: ['50', '60', '40'],
  correctOrder: ['40', '60', '50'],
  hint: 'First mid=3 (40), then right half [4..6] has mid=5 (60), then [4..4] has mid=4 (50).',
  explanation: 'Mid 1: arr[3]=40 (<50) -> Mid 2: arr[5]=60 (>50) -> Mid 3: arr[4]=50 (found!).',
};

interface PuzzleArenaViewProps {
  onInspect?: (action: string, details: string) => void;
}

export const PuzzleArenaView: React.FC<PuzzleArenaViewProps> = ({ onInspect }) => {
  const { progress, recordPuzzleSolved } = useProgress();
  const { showToast } = useToast();

  const [selectedId, setSelectedId] = useState(DSA_PUZZLES[0].id);
  const [items, setItems] = useState<string[]>([...DSA_PUZZLES[0].initialItems]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);

  const puzzle = DSA_PUZZLES.find((p) => p.id === selectedId) ?? DSA_PUZZLES[0];

  function selectPuzzle(next: DsaPuzzle) {
    setSelectedId(next.id);
    setItems([...next.initialItems]);
    setStatus('idle');
    setShowHint(false);
    setDragIndex(null);
  }

  function swapPositions(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
    setStatus('idle');
  }

  function handleVerify() {
    const matches =
      items.length === puzzle.correctOrder.length &&
      items.every((val, idx) => val === puzzle.correctOrder[idx]);
    onInspect?.('DSA Puzzle Verify', `${puzzle.title} (${matches ? 'SOLVED' : 'TRY AGAIN'})`);
    if (matches) {
      setStatus('correct');
      recordPuzzleSolved(puzzle.id, puzzle.title);
      showToast('Puzzle Solved!', `${puzzle.title} verified (+45 XP).`, 'success');
    } else {
      setStatus('wrong');
      showToast('Not Quite Right', 'Adjust tile ordering or use the hint.', 'warning');
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      <div className="p-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Puzzle className="w-5 h-5 text-purple-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              DSA Puzzle Arena
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Drag and drop tiles (or use the arrow buttons) to construct the exact algorithm output sequence.
          </p>
        </div>

        <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
          Solved: {progress.puzzlesSolvedIds.length} / {DSA_PUZZLES.length}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Puzzle List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-3 space-y-2 max-h-[560px] overflow-y-auto">
          {DSA_PUZZLES.map((p) => {
            const solved = progress.puzzlesSolvedIds.includes(p.id);
            const active = p.id === puzzle.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPuzzle(p)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-purple-500 bg-purple-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {p.title}
                  </span>
                  {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{p.topic}</span>
              </button>
            );
          })}
        </div>

        {/* Active Interactive Board */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                {puzzle.topic}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {puzzle.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
            </button>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{puzzle.prompt}</p>

          {showHint && (
            <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200">
              Hint: {puzzle.hint}
            </div>
          )}

          {/* Draggable / Reorderable Tiles */}
          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {items.map((val, idx) => (
                <div
                  key={`${val}-${idx}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) swapPositions(dragIndex, idx);
                    setDragIndex(null);
                  }}
                  className={`flex flex-col items-center gap-2 p-3 min-w-[82px] rounded-xl border cursor-grab active:cursor-grabbing select-none transition-all ${
                    status === 'correct'
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : status === 'wrong'
                        ? 'border-rose-500/60 bg-rose-500/10'
                        : 'border-cyan-500/40 bg-white dark:bg-slate-900 shadow-sm hover:border-cyan-400'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                    <GripVertical className="w-3 h-3" />
                    <span>Pos {idx + 1}</span>
                  </div>
                  <span className="text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {val}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => swapPositions(idx, idx - 1)}
                      aria-label={`Move ${val} left`}
                      className="p-1 rounded bg-slate-100 dark:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => swapPositions(idx, idx + 1)}
                      aria-label={`Move ${val} right`}
                      className="p-1 rounded bg-slate-100 dark:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setItems([...puzzle.initialItems]);
                setStatus('idle');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Tiles</span>
            </button>

            <button
              type="button"
              onClick={handleVerify}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-600 to-purple-600 text-white cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Verify Answer</span>
            </button>
          </div>

          {status === 'correct' && (
            <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Exact Sequence Verified!</span>
              </div>
              <p>{puzzle.explanation}</p>
            </div>
          )}

          {status === 'wrong' && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>Order is not correct yet. Trace each operation carefully and try again.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
