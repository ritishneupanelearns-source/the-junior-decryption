import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus, Undo2, Volume2, VolumeX, X } from 'lucide-react';
import { FlowingAuraBackdrop, useBackdropDisabled } from '../../../shared';
import {
  CHEER_MESSAGES,
  TAP_BRAINY_MESSAGES,
  TOOL_REACTIONS,
  pickFromList,
  type BrainyMood,
} from '../logic/brainyMascot';
import { paintAudio, type ContinuousStrokeTool } from '../logic/brainyPaintAudio';
import {
  BRAINY_BRUSH_STEP,
  BRAINY_CANVAS_HEIGHT,
  BRAINY_CANVAS_WIDTH,
  BRAINY_MAX_BRUSH_SIZE,
  BRAINY_MAX_UNDO,
  BRAINY_MIN_BRUSH_SIZE,
  BRAINY_PAINT_COLORS,
  BRAINY_QUICK_SIZES,
  BRAINY_TOOLS,
  clampBrushSize,
  clampToBrainyPaper,
  floodFillImageData,
  getToolDef,
  traceBezierAnchors,
  type BezierAnchor,
  type BrainyPaintTool,
  type Point,
} from '../logic/brainyPaintLogic';
import { BrainyPaintMascot } from './BrainyPaintMascot';
import { BrainyToolIcon } from './BrainyToolIcon';
import styles from './PaintPage.module.css';

interface SelectionSession {
  /** Original integer-snapped polygon in paper coordinates. */
  pts: Point[];
  /** Current integer bounding box. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Original lossless cutout canvas — NEVER re-clipped on repeat drags! */
  piece: HTMLCanvasElement;
  /** Original white-patched background below the cutout. */
  bgUnder: ImageData;
  /** Current integer offset from when the piece was originally lifted. */
  offsetX: number;
  offsetY: number;
  /** Clean canvas snapshot before selection started (used when deselecting without moving). */
  preSelectClean: ImageData;
  hasMoved: boolean;
}

interface InlineTextDraft {
  paperX: number;
  paperY: number;
  leftPct: number;
  topPct: number;
  value: string;
}

interface LoupeState {
  visible: boolean;
  screenX: number;
  screenY: number;
  px: number;
  py: number;
  hex: string;
}

interface CurveDraft {
  a: Point;
  b: Point;
  base: ImageData;
}

const FREEHAND_TOOLS = new Set<BrainyPaintTool>(['pencil', 'brush', 'eraser', 'spray']);
const LOUPE_GRID = 11;
const LOUPE_SIZE = 110;

function roundPts(pts: readonly Point[]): Point[] {
  return pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Brainy Paint — creative, tactile Grade 2 art studio.
 * Features: inline on-canvas text box, crisp lossless Lasso/Select moving (zero blur),
 * Illustrator-style Bezier Pen tool, live zoomed Color Picker loupe, variable +/- brush size,
 * rich multi-color artistic icons, 16 colors, 6 menus, Undo/Redo, Start over confirm, and PNG Save.
 */
export function PaintPage() {
  useBackdropDisabled(true);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const posElRef = useRef<HTMLSpanElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const historyRef = useRef<ImageData[]>([]);
  const futureRef = useRef<ImageData[]>([]);
  const zoomedRef = useRef<boolean>(false);
  const startRef = useRef<Point | null>(null);
  const lastRef = useRef<Point | null>(null);
  const baseRef = useRef<ImageData | null>(null);
  const pathRef = useRef<Point[]>([]);

  const selRef = useRef<SelectionSession | null>(null);
  const dragFromRef = useRef<{ pt: Point; startOffX: number; startOffY: number } | null>(
    null,
  );
  const curveRef = useRef<CurveDraft | null>(null);
  const polyRef = useRef<Point[] | null>(null);

  // Illustrator-style Pen tool state
  const penNodesRef = useRef<BezierAnchor[]>([]);
  const penBaseRef = useRef<ImageData | null>(null);
  const penDraggingIdxRef = useRef<number | null>(null);

  const [tool, setTool] = useState<BrainyPaintTool>('pencil');
  const [color, setColor] = useState<string>(BRAINY_PAINT_COLORS[0]!.hex);
  const [size, setSize] = useState<number>(16);
  const [filled, setFilled] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [confirming, setConfirming] = useState<boolean>(false);
  const [openMenu, setOpenMenu] = useState<string>('');
  const [textDraft, setTextDraft] = useState<InlineTextDraft | null>(null);
  const [penActive, setPenActive] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [mood, setMood] = useState<BrainyMood>('wave');
  const [mascotMsg, setMascotMsg] = useState<string>('Hi friend! Let’s draw!');
  const [loupe, setLoupe] = useState<LoupeState>({
    visible: false,
    screenX: 0,
    screenY: 0,
    px: 0,
    py: 0,
    hex: '#192B3A',
  });

  const moodTimerRef = useRef<number | null>(null);
  const msgIdxRef = useRef<number>(0);
  const lastMovePtRef = useRef<Point | null>(null);
  const strokeCountRef = useRef<number>(0);

  const showMascot = useCallback(
    (nextMood: BrainyMood, nextMsg: string, revertMs = 2600) => {
      if (moodTimerRef.current !== null) {
        window.clearTimeout(moodTimerRef.current);
        moodTimerRef.current = null;
      }
      setMood(nextMood);
      setMascotMsg(nextMsg);
      if (revertMs > 0) {
        moodTimerRef.current = window.setTimeout(() => {
          setMood('idle');
          moodTimerRef.current = null;
        }, revertMs);
      }
    },
    [],
  );

  // Welcome wave settles gently into a calm breathing buddy after a moment
  useEffect(() => {
    paintAudio.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    const waveTimer = window.setTimeout(() => {
      setMood((curr) => (curr === 'wave' ? 'idle' : curr));
    }, 3400);
    return () => {
      window.clearTimeout(waveTimer);
      if (moodTimerRef.current !== null) {
        window.clearTimeout(moodTimerRef.current);
      }
      paintAudio.stopStroke();
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      paintAudio.setEnabled(next);
      if (next) {
        paintAudio.playCue('selectTool');
        showMascot('cheer', 'Sound is on! Pssssh!');
      } else {
        showMascot('idle', 'Quiet cozy mode!');
      }
      return next;
    });
  }, [showMascot]);

  const handleTapBrainy = useCallback(() => {
    msgIdxRef.current += 1;
    paintAudio.playCue('giggle');
    showMascot('giggle', pickFromList(TAP_BRAINY_MESSAGES, msgIdxRef.current), 2400);
  }, [showMascot]);

  const wipePaper = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, BRAINY_CANVAS_WIDTH, BRAINY_CANVAS_HEIGHT);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctxRef.current = ctx;
    wipePaper();
  }, [wipePaper]);

  const snap = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return null;
    futureRef.current = [];
    const img = ctx.getImageData(0, 0, BRAINY_CANVAS_WIDTH, BRAINY_CANVAS_HEIGHT);
    historyRef.current.push(img);
    if (historyRef.current.length > BRAINY_MAX_UNDO) {
      historyRef.current.shift();
    }
    return img;
  }, []);

  const trace = useCallback((pts: readonly Point[]) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  }, []);

  const drawSelectionMarquee = useCallback(
    (sel: SelectionSession) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const movedPts = sel.pts.map((p) => ({
        x: p.x + sel.offsetX,
        y: p.y + sel.offsetY,
      }));
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0F7479';
      trace(movedPts);
      ctx.stroke();
      ctx.restore();
    },
    [trace],
  );

  /** Composites the lossless original cutout at exact integer coordinates — zero blur ever! */
  const renderSelectionFrame = useCallback(
    (sel: SelectionSession, withMarquee: boolean) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      ctx.putImageData(sel.bgUnder, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sel.piece, Math.round(sel.offsetX), Math.round(sel.offsetY));
      ctx.restore();
      if (withMarquee) {
        drawSelectionMarquee(sel);
      }
    },
    [drawSelectionMarquee],
  );

  const settleSelection = useCallback(() => {
    const sel = selRef.current;
    const ctx = ctxRef.current;
    if (sel && ctx) {
      if (sel.hasMoved) {
        renderSelectionFrame(sel, false);
      } else {
        ctx.putImageData(sel.preSelectClean, 0, 0);
      }
    }
    selRef.current = null;
    dragFromRef.current = null;
  }, [renderSelectionFrame]);

  const applyPenStyle = useCallback(
    (activeTool: BrainyPaintTool) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const stroke = activeTool === 'eraser' ? '#ffffff' : color;
      ctx.strokeStyle = stroke;
      ctx.fillStyle = stroke;
      ctx.lineWidth = activeTool === 'eraser' ? size * 2 : size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    },
    [color, size],
  );

  const drawPenOverlay = useCallback(
    (nodes: readonly BezierAnchor[], cursorPt: Point | null) => {
      const ctx = ctxRef.current;
      const base = penBaseRef.current;
      if (!ctx || !base) return;
      ctx.putImageData(base, 0, 0);

      // Actual stroke preview
      if (nodes.length >= 2) {
        ctx.save();
        applyPenStyle('pen');
        traceBezierAnchors(ctx, nodes, false);
        ctx.stroke();
        ctx.restore();
      }

      // Live rubber-band curve to cursor
      const lastNode = nodes[nodes.length - 1];
      if (lastNode && cursorPt) {
        ctx.save();
        ctx.strokeStyle = '#0F7479';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(lastNode.anchor.x, lastNode.anchor.y);
        const c1 = lastNode.outHandle ?? lastNode.anchor;
        ctx.bezierCurveTo(c1.x, c1.y, cursorPt.x, cursorPt.y, cursorPt.x, cursorPt.y);
        ctx.stroke();
        ctx.restore();
      }

      // Handle lines + circles + anchor squares (classic Illustrator look)
      ctx.save();
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i]!;
        if (n.inHandle) {
          ctx.strokeStyle = '#0F7479';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(n.anchor.x, n.anchor.y);
          ctx.lineTo(n.inHandle.x, n.inHandle.y);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(n.inHandle.x, n.inHandle.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (n.outHandle) {
          ctx.strokeStyle = '#0F7479';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(n.anchor.x, n.anchor.y);
          ctx.lineTo(n.outHandle.x, n.outHandle.y);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(n.outHandle.x, n.outHandle.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // First anchor halo when ready to close
        const isFirst = i === 0 && nodes.length >= 3;
        if (isFirst) {
          ctx.strokeStyle = '#F58A1F';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(n.anchor.x, n.anchor.y, 11, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isFirst ? '#FFD23F' : '#FFFFFF';
        ctx.strokeStyle = '#192B3A';
        ctx.lineWidth = 2;
        ctx.fillRect(n.anchor.x - 5, n.anchor.y - 5, 10, 10);
        ctx.strokeRect(n.anchor.x - 5, n.anchor.y - 5, 10, 10);
      }
      ctx.restore();
    },
    [applyPenStyle],
  );

  const finishPenPath = useCallback(
    (closed: boolean) => {
      const nodes = penNodesRef.current;
      const base = penBaseRef.current;
      const ctx = ctxRef.current;
      if (!ctx || !base || nodes.length === 0) {
        penNodesRef.current = [];
        penBaseRef.current = null;
        penDraggingIdxRef.current = null;
        setPenActive(false);
        return;
      }

      ctx.putImageData(base, 0, 0);
      if (nodes.length >= 2) {
        snap();
        applyPenStyle('pen');
        traceBezierAnchors(ctx, nodes, closed);
        if (closed && filled) {
          ctx.fill();
        }
        ctx.stroke();
      }
      penNodesRef.current = [];
      penBaseRef.current = null;
      penDraggingIdxRef.current = null;
      setPenActive(false);
      paintAudio.playCue('penClose');
      showMascot('cheer', closed ? 'Magic closed shape!' : 'Smooth curve!');
      setMessage(closed ? 'Closed curve done!' : 'Curve done!');
    },
    [applyPenStyle, filled, showMascot, snap],
  );

  const cancelPenPath = useCallback(() => {
    const ctx = ctxRef.current;
    if (ctx && penBaseRef.current) {
      ctx.putImageData(penBaseRef.current, 0, 0);
    }
    penNodesRef.current = [];
    penBaseRef.current = null;
    penDraggingIdxRef.current = null;
    setPenActive(false);
  }, []);

  const settleAll = useCallback(() => {
    settleSelection();
    if (penNodesRef.current.length > 0) {
      finishPenPath(false);
    }
    curveRef.current = null;
    polyRef.current = null;
    startRef.current = null;
  }, [finishPenPath, settleSelection]);

  const commitInlineText = useCallback(() => {
    if (!textDraft) return;
    const text = textDraft.value.trim();
    const { paperX, paperY } = textDraft;
    setTextDraft(null);
    if (!text || !ctxRef.current) return;

    snap();
    const ctx = ctxRef.current;
    applyPenStyle('words');
    ctx.textBaseline = 'top';
    ctx.font = `900 ${Math.max(18, 18 + size * 1.6)}px Nunito, system-ui, sans-serif`;
    ctx.fillText(text, Math.round(paperX), Math.round(paperY));
    paintAudio.playCue('words');
    showMascot('cheer', `Love "${text.slice(0, 12)}"!`);
  }, [applyPenStyle, showMascot, size, snap, textDraft]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (textDraft) {
        if (e.key === 'Escape') setTextDraft(null);
        return;
      }
      if (e.key === 'Escape') {
        setOpenMenu('');
        setConfirming(false);
        if (penNodesRef.current.length > 0) cancelPenPath();
      } else if (e.key === 'Enter' && penNodesRef.current.length > 0) {
        e.preventDefault();
        finishPenPath(false);
      }
    }
    function onPointerDown(e: PointerEvent) {
      if (
        openMenu &&
        headerRef.current &&
        e.target instanceof Node &&
        !headerRef.current.contains(e.target)
      ) {
        setOpenMenu('');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [cancelPenPath, finishPenPath, openMenu, textDraft]);

  const createSelectionFromPath = useCallback(
    (rawPts: Point[]) => {
      const ctx = ctxRef.current;
      const canvas = canvasRef.current;
      if (!ctx || !canvas || rawPts.length < 2) return;
      const pts = roundPts(rawPts);
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      const w = Math.max(...xs) - x;
      const h = Math.max(...ys) - y;
      if (w < 4 || h < 4) return;

      const preSelectClean = ctx.getImageData(
        0,
        0,
        BRAINY_CANVAS_WIDTH,
        BRAINY_CANVAS_HEIGHT,
      );

      // Build lossless cutout piece ONCE so dragging 50 times stays pixel-sharp!
      const piece = document.createElement('canvas');
      piece.width = BRAINY_CANVAS_WIDTH;
      piece.height = BRAINY_CANVAS_HEIGHT;
      const pc = piece.getContext('2d');
      if (!pc) return;
      pc.imageSmoothingEnabled = false;
      pc.beginPath();
      pts.forEach((q, idx) => {
        if (idx === 0) pc.moveTo(q.x, q.y);
        else pc.lineTo(q.x, q.y);
      });
      pc.closePath();
      pc.clip();
      pc.drawImage(canvas, 0, 0);

      // Create clean background snapshot with the lifted region filled white
      const bgCanvas = document.createElement('canvas');
      bgCanvas.width = BRAINY_CANVAS_WIDTH;
      bgCanvas.height = BRAINY_CANVAS_HEIGHT;
      const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
      if (!bgCtx) return;
      bgCtx.putImageData(preSelectClean, 0, 0);
      bgCtx.fillStyle = '#ffffff';
      bgCtx.beginPath();
      pts.forEach((q, idx) => {
        if (idx === 0) bgCtx.moveTo(q.x, q.y);
        else bgCtx.lineTo(q.x, q.y);
      });
      bgCtx.closePath();
      bgCtx.fill();

      const sel: SelectionSession = {
        pts,
        x,
        y,
        w,
        h,
        piece,
        bgUnder: bgCtx.getImageData(0, 0, BRAINY_CANVAS_WIDTH, BRAINY_CANVAS_HEIGHT),
        offsetX: 0,
        offsetY: 0,
        preSelectClean,
        hasMoved: false,
      };
      selRef.current = sel;
      drawSelectionMarquee(sel);
    },
    [drawSelectionMarquee],
  );

  const redrawTransform = useCallback(
    (change: (c: CanvasRenderingContext2D) => void) => {
      const ctx = ctxRef.current;
      const canvas = canvasRef.current;
      if (!ctx || !canvas) return;
      settleAll();
      snap();
      const copy = document.createElement('canvas');
      copy.width = BRAINY_CANVAS_WIDTH;
      copy.height = BRAINY_CANVAS_HEIGHT;
      copy.getContext('2d')?.drawImage(canvas, 0, 0);
      ctx.save();
      change(ctx);
      ctx.drawImage(copy, 0, 0);
      ctx.restore();
    },
    [settleAll, snap],
  );

  const stepHistory = useCallback(
    (direction: 'undo' | 'redo') => {
      const ctx = ctxRef.current;
      settleAll();
      const from = direction === 'undo' ? historyRef.current : futureRef.current;
      const to = direction === 'undo' ? futureRef.current : historyRef.current;
      const img = from.pop();
      if (!img || !ctx) return;
      to.push(ctx.getImageData(0, 0, BRAINY_CANVAS_WIDTH, BRAINY_CANVAS_HEIGHT));
      ctx.putImageData(img, 0, 0);
    },
    [settleAll],
  );

  const toggleZoom = useCallback((e: ReactPointerEvent<HTMLCanvasElement> | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    zoomedRef.current = !zoomedRef.current && Boolean(e);
    if (zoomedRef.current && e) {
      const r = canvas.getBoundingClientRect();
      const ox = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      const oy = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      canvas.style.transformOrigin = `${ox}% ${oy}%`;
    }
    canvas.style.transform = zoomedRef.current ? 'scale(2)' : 'none';
  }, []);

  const getPaperPoint = useCallback((e: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * BRAINY_CANVAS_WIDTH) / Math.max(1, r.width);
    const y = ((e.clientY - r.top) * BRAINY_CANVAS_HEIGHT) / Math.max(1, r.height);
    return clampToBrainyPaper(x, y);
  }, []);

  const updatePickerLoupe = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const ctx = ctxRef.current;
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!ctx || !canvas || !stage) return;

      const pt = getPaperPoint(e);
      const px = Math.max(0, Math.min(BRAINY_CANVAS_WIDTH - 1, Math.floor(pt.x)));
      const py = Math.max(0, Math.min(BRAINY_CANVAS_HEIGHT - 1, Math.floor(pt.y)));
      const d = ctx.getImageData(px, py, 1, 1).data;
      const hex = rgbToHex(d[0] ?? 255, d[1] ?? 255, d[2] ?? 255);

      const sRect = stage.getBoundingClientRect();
      const sx = e.clientX - sRect.left;
      const sy = e.clientY - sRect.top;
      setLoupe({ visible: true, screenX: sx, screenY: sy, px, py, hex });
    },
    [getPaperPoint],
  );

  // Draw magnified loupe pixels after React commits the mount so even frame 1 is crisp.
  useEffect(() => {
    if (tool !== 'picker' || !loupe.visible) return;
    const canvas = canvasRef.current;
    const lc = loupeCanvasRef.current;
    const lctx = lc?.getContext('2d');
    if (!canvas || !lc || !lctx) return;

    const half = Math.floor(LOUPE_GRID / 2);
    const cell = LOUPE_SIZE / LOUPE_GRID;
    lctx.clearRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
    lctx.imageSmoothingEnabled = false;
    lctx.fillStyle = '#ffffff';
    lctx.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
    lctx.drawImage(
      canvas,
      loupe.px - half,
      loupe.py - half,
      LOUPE_GRID,
      LOUPE_GRID,
      0,
      0,
      LOUPE_SIZE,
      LOUPE_SIZE,
    );

    lctx.strokeStyle = 'rgba(25,43,58,0.16)';
    lctx.lineWidth = 1;
    for (let i = 1; i < LOUPE_GRID; i += 1) {
      const pos = Math.round(i * cell) + 0.5;
      lctx.beginPath();
      lctx.moveTo(pos, 0);
      lctx.lineTo(pos, LOUPE_SIZE);
      lctx.moveTo(0, pos);
      lctx.lineTo(LOUPE_SIZE, pos);
      lctx.stroke();
    }
    lctx.strokeStyle = '#192B3A';
    lctx.lineWidth = 2.5;
    lctx.strokeRect(half * cell, half * cell, cell, cell);
    lctx.strokeStyle = '#FFFFFF';
    lctx.lineWidth = 1;
    lctx.strokeRect(half * cell + 2, half * cell + 2, cell - 4, cell - 4);
  }, [loupe, tool]);

  const drawSegment = useCallback((a: Point, b: Point) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }, []);

  const drawSpray = useCallback(
    (p: Point) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const radius = size + 10;
      for (let i = 0; i < 30; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * radius;
        ctx.fillRect(p.x + dist * Math.cos(angle), p.y + dist * Math.sin(angle), 3, 3);
      }
    },
    [size],
  );

  const drawFreehand = useCallback(
    (activeTool: BrainyPaintTool, a: Point, b: Point) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      if (activeTool === 'spray') {
        drawSpray(b);
        return;
      }
      if (activeTool === 'pencil') {
        ctx.lineWidth = Math.max(2, size / 4);
      }
      drawSegment(a, b);
    },
    [drawSegment, drawSpray, size],
  );

  const drawShape = useCallback(
    (activeTool: BrainyPaintTool, a: Point, b: Point) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      if (activeTool === 'line' || activeTool === 'curve') {
        drawSegment(a, b);
        return;
      }
      ctx.beginPath();
      if (activeTool === 'square') {
        ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      } else if (activeTool === 'round') {
        ctx.roundRect(
          Math.min(a.x, b.x),
          Math.min(a.y, b.y),
          Math.abs(b.x - a.x),
          Math.abs(b.y - a.y),
          28,
        );
      } else if (activeTool === 'circle') {
        ctx.ellipse(
          (a.x + b.x) / 2,
          (a.y + b.y) / 2,
          Math.max(1, Math.abs(b.x - a.x) / 2),
          Math.max(1, Math.abs(b.y - a.y) / 2),
          0,
          0,
          Math.PI * 2,
        );
      } else if (activeTool === 'triangle') {
        ctx.moveTo((a.x + b.x) / 2, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(a.x, b.y);
        ctx.closePath();
      }
      if (filled) ctx.fill();
      ctx.stroke();
    },
    [drawSegment, filled],
  );

  const stampStar = useCallback(
    (p: Point) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const big = size * 2 + 20;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 ? big / 2 : big;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(p.x + r * Math.cos(a), p.y + r * Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
    },
    [size],
  );

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const ctx = ctxRef.current;
      const stage = stageRef.current;
      if (!ctx || confirming) return;
      e.preventDefault();
      if (textDraft) {
        commitInlineText();
        return;
      }

      const pt = getPaperPoint(e);
      if (message || openMenu) {
        setMessage('');
        setOpenMenu('');
      }

      if (tool === 'zoom') {
        toggleZoom(e);
        return;
      }

      if (tool === 'picker') {
        const px = Math.max(0, Math.min(BRAINY_CANVAS_WIDTH - 1, Math.floor(pt.x)));
        const py = Math.max(0, Math.min(BRAINY_CANVAS_HEIGHT - 1, Math.floor(pt.y)));
        const d = ctx.getImageData(px, py, 1, 1).data;
        const hex = rgbToHex(d[0] ?? 255, d[1] ?? 255, d[2] ?? 255);
        setColor(hex);
        setTool('brush');
        setLoupe((prev) => ({ ...prev, visible: false }));
        paintAudio.playCue('pick');
        showMascot('cheer', 'Ooooh, nice color pick!');
        setMessage(`Picked ${hex}`);
        return;
      }

      if (tool === 'words') {
        if (!stage) return;
        const cRect = e.currentTarget.getBoundingClientRect();
        const sRect = stage.getBoundingClientRect();
        const leftPct = ((e.clientX - sRect.left) / Math.max(1, sRect.width)) * 100;
        const topPct = ((e.clientY - sRect.top) / Math.max(1, sRect.height)) * 100;
        setTextDraft({
          paperX:
            ((e.clientX - cRect.left) * BRAINY_CANVAS_WIDTH) / Math.max(1, cRect.width),
          paperY:
            ((e.clientY - cRect.top) * BRAINY_CANVAS_HEIGHT) / Math.max(1, cRect.height),
          leftPct: Math.max(4, Math.min(72, leftPct)),
          topPct: Math.max(6, Math.min(82, topPct)),
          value: '',
        });
        return;
      }

      if (tool === 'pen') {
        const nodes = penNodesRef.current;
        if (nodes.length === 0) {
          penBaseRef.current = ctx.getImageData(
            0,
            0,
            BRAINY_CANVAS_WIDTH,
            BRAINY_CANVAS_HEIGHT,
          );
          setPenActive(true);
        } else if (nodes.length >= 3) {
          const first = nodes[0]!;
          if (Math.hypot(pt.x - first.anchor.x, pt.y - first.anchor.y) <= 18) {
            finishPenPath(true);
            return;
          }
        }
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const newAnchor: BezierAnchor = {
          anchor: pt,
          inHandle: null,
          outHandle: null,
        };
        nodes.push(newAnchor);
        penDraggingIdxRef.current = nodes.length - 1;
        paintAudio.playCue('penAnchor');
        showMascot(
          'curious',
          nodes.length === 1 ? 'Drag to bend it!' : 'Keep curving!',
          0,
        );
        drawPenOverlay(nodes, pt);
        return;
      }

      if (tool === 'select' || tool === 'lasso') {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const sel = selRef.current;
        const curX = sel ? sel.x + sel.offsetX : 0;
        const curY = sel ? sel.y + sel.offsetY : 0;
        if (
          sel &&
          pt.x >= curX &&
          pt.x <= curX + sel.w &&
          pt.y >= curY &&
          pt.y <= curY + sel.h
        ) {
          // Record undo snapshot ONLY on the first drag of this lossless selection
          if (!sel.hasMoved) {
            historyRef.current.push(sel.preSelectClean);
            if (historyRef.current.length > BRAINY_MAX_UNDO) {
              historyRef.current.shift();
            }
            futureRef.current = [];
            sel.hasMoved = true;
          }
          dragFromRef.current = {
            pt,
            startOffX: sel.offsetX,
            startOffY: sel.offsetY,
          };
          paintAudio.playCue('lassoLift');
          showMascot('curious', 'Slide it anywhere!', 0);
          return;
        }
        settleSelection();
        startRef.current = pt;
        pathRef.current = [pt];
        baseRef.current = ctx.getImageData(
          0,
          0,
          BRAINY_CANVAS_WIDTH,
          BRAINY_CANVAS_HEIGHT,
        );
        paintAudio.playCue('selectTool');
        return;
      }

      if (tool === 'curve' && curveRef.current) {
        const k = curveRef.current;
        ctx.putImageData(k.base, 0, 0);
        applyPenStyle(tool);
        ctx.beginPath();
        ctx.moveTo(k.a.x, k.a.y);
        ctx.quadraticCurveTo(pt.x, pt.y, k.b.x, k.b.y);
        ctx.stroke();
        curveRef.current = null;
        return;
      }

      if (tool === 'corners') {
        applyPenStyle(tool);
        const poly = polyRef.current;
        if (!poly) {
          snap();
          applyPenStyle(tool);
          polyRef.current = [pt];
          drawSegment(pt, pt);
          return;
        }
        const first = poly[0];
        if (poly.length > 2 && first && Math.hypot(pt.x - first.x, pt.y - first.y) < 30) {
          trace(poly);
          if (filled) ctx.fill();
          ctx.stroke();
          polyRef.current = null;
          return;
        }
        const prev = poly[poly.length - 1];
        if (prev) drawSegment(prev, pt);
        poly.push(pt);
        return;
      }

      const taken = snap();
      applyPenStyle(tool);

      if (tool === 'fill') {
        const img = ctx.getImageData(0, 0, BRAINY_CANVAS_WIDTH, BRAINY_CANVAS_HEIGHT);
        floodFillImageData(img, pt.x, pt.y, color);
        ctx.putImageData(img, 0, 0);
        paintAudio.playCue('fill');
        msgIdxRef.current += 1;
        showMascot('cheer', 'Splash! So colorful!');
        return;
      }

      if (tool === 'star') {
        stampStar(pt);
        paintAudio.playCue('star');
        msgIdxRef.current += 1;
        showMascot('cheer', 'Shiny star! Sparkle!');
        return;
      }

      e.currentTarget.setPointerCapture?.(e.pointerId);
      startRef.current = pt;
      lastRef.current = pt;
      lastMovePtRef.current = pt;
      baseRef.current = taken;
      if (FREEHAND_TOOLS.has(tool)) {
        drawFreehand(tool, pt, pt);
        paintAudio.startStroke(tool as ContinuousStrokeTool);
        if (moodTimerRef.current !== null) {
          window.clearTimeout(moodTimerRef.current);
          moodTimerRef.current = null;
        }
        setMood('draw');
        setMascotMsg(tool === 'spray' ? 'Psssssh!' : 'Drawing magic...');
      }
    },
    [
      applyPenStyle,
      color,
      commitInlineText,
      confirming,
      drawFreehand,
      drawPenOverlay,
      drawSegment,
      filled,
      finishPenPath,
      getPaperPoint,
      message,
      openMenu,
      settleSelection,
      showMascot,
      snap,
      stampStar,
      textDraft,
      toggleZoom,
      tool,
      trace,
    ],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const pt = getPaperPoint(e);
      if (posElRef.current) {
        posElRef.current.textContent = `${Math.round(pt.x)}, ${Math.round(pt.y)}`;
      }

      if (tool === 'picker') {
        updatePickerLoupe(e);
        return;
      }

      if (tool === 'pen' && penNodesRef.current.length > 0) {
        const idx = penDraggingIdxRef.current;
        if (idx !== null) {
          const node = penNodesRef.current[idx];
          if (node) {
            const dx = pt.x - node.anchor.x;
            const dy = pt.y - node.anchor.y;
            if (Math.hypot(dx, dy) > 4) {
              node.outHandle = { x: pt.x, y: pt.y };
              node.inHandle = { x: node.anchor.x - dx, y: node.anchor.y - dy };
            }
          }
          drawPenOverlay(penNodesRef.current, null);
        } else {
          drawPenOverlay(penNodesRef.current, pt);
        }
        return;
      }

      const drag = dragFromRef.current;
      const sel = selRef.current;
      if (drag && sel) {
        // Snap strictly to integer pixels so repeated drags stay razor-sharp!
        sel.offsetX = Math.round(drag.startOffX + (pt.x - drag.pt.x));
        sel.offsetY = Math.round(drag.startOffY + (pt.y - drag.pt.y));
        renderSelectionFrame(sel, true);
        return;
      }

      const start = startRef.current;
      const last = lastRef.current;
      if (!start) return;

      if (tool === 'select' || tool === 'lasso') {
        if (tool === 'lasso') {
          pathRef.current.push(pt);
        } else {
          pathRef.current = [start, { x: pt.x, y: start.y }, pt, { x: start.x, y: pt.y }];
        }
        if (baseRef.current) {
          ctx.putImageData(baseRef.current, 0, 0);
        }
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#0F7479';
        trace(pathRef.current);
        ctx.stroke();
        ctx.restore();
        return;
      }

      applyPenStyle(tool);
      if (FREEHAND_TOOLS.has(tool)) {
        drawFreehand(tool, last ?? pt, pt);
        const prev = lastMovePtRef.current ?? pt;
        const speed = Math.hypot(pt.x - prev.x, pt.y - prev.y);
        lastMovePtRef.current = pt;
        paintAudio.updateStroke(speed);
      } else if (baseRef.current) {
        ctx.putImageData(baseRef.current, 0, 0);
        drawShape(tool, start, pt);
      }
      lastRef.current = pt;
    },
    [
      applyPenStyle,
      drawFreehand,
      drawPenOverlay,
      drawShape,
      getPaperPoint,
      renderSelectionFrame,
      tool,
      trace,
      updatePickerLoupe,
    ],
  );

  const handlePointerUp = useCallback(() => {
    paintAudio.stopStroke();
    lastMovePtRef.current = null;
    if (tool === 'pen') {
      penDraggingIdxRef.current = null;
      return;
    }
    if (dragFromRef.current) {
      dragFromRef.current = null;
      paintAudio.playCue('lassoDrop');
      showMascot('cheer', 'Right in the spot!');
      return;
    }
    if (startRef.current && (tool === 'select' || tool === 'lasso')) {
      if (baseRef.current && ctxRef.current) {
        ctxRef.current.putImageData(baseRef.current, 0, 0);
      }
      createSelectionFromPath(pathRef.current);
      if (pathRef.current.length > 2) {
        paintAudio.playCue('lassoLift');
        showMascot('curious', 'Got it! Drag it now!', 2200);
      }
    } else if (
      startRef.current &&
      tool === 'curve' &&
      lastRef.current &&
      baseRef.current
    ) {
      curveRef.current = {
        a: startRef.current,
        b: lastRef.current,
        base: baseRef.current,
      };
      paintAudio.playCue('shape');
      showMascot('curious', 'Now tap to bend it!');
    } else if (startRef.current) {
      strokeCountRef.current += 1;
      if (FREEHAND_TOOLS.has(tool)) {
        if (strokeCountRef.current % 3 === 0) {
          msgIdxRef.current += 1;
          showMascot('cheer', pickFromList(CHEER_MESSAGES, msgIdxRef.current), 2400);
        } else {
          setMood('idle');
        }
      } else {
        paintAudio.playCue('shape');
        msgIdxRef.current += 1;
        showMascot('cheer', pickFromList(CHEER_MESSAGES, msgIdxRef.current), 2200);
      }
    }
    startRef.current = null;
    lastRef.current = null;
  }, [createSelectionFromPath, showMascot, tool]);

  const handleAskClear = useCallback(() => {
    setConfirming(true);
    setOpenMenu('');
  }, []);

  const handleClearConfirmed = useCallback(() => {
    settleAll();
    setTextDraft(null);
    snap();
    wipePaper();
    setConfirming(false);
    paintAudio.playCue('clear');
    showMascot('wave', 'Fresh paper! Start anew!', 2800);
  }, [settleAll, showMascot, snap, wipePaper]);

  const handleSave = useCallback(() => {
    settleAll();
    setOpenMenu('');
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = 'brainy-paint.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      paintAudio.playCue('save');
      showMascot('cheer', 'Saved your masterpiece!', 3200);
      setMessage('Saved!');
    } catch {
      setMessage('Could not save');
    }
  }, [settleAll, showMascot]);

  const activeDef = getToolDef(tool);

  const runMenuAction = useCallback(
    (actionId: string) => {
      setOpenMenu('');
      switch (actionId) {
        case 'new':
        case 'clear':
          handleAskClear();
          return;
        case 'save':
          handleSave();
          return;
        case 'undo':
          stepHistory('undo');
          return;
        case 'redo':
          stepHistory('redo');
          return;
        case 'select-all':
          settleAll();
          createSelectionFromPath([
            { x: 0, y: 0 },
            { x: BRAINY_CANVAS_WIDTH, y: 0 },
            { x: BRAINY_CANVAS_WIDTH, y: BRAINY_CANVAS_HEIGHT },
            { x: 0, y: BRAINY_CANVAS_HEIGHT },
          ]);
          setTool('select');
          return;
        case 'delete-selected': {
          const sel = selRef.current;
          const ctx = ctxRef.current;
          if (!sel || !ctx) return;
          historyRef.current.push(sel.preSelectClean);
          if (historyRef.current.length > BRAINY_MAX_UNDO) historyRef.current.shift();
          futureRef.current = [];
          ctx.putImageData(sel.bgUnder, 0, 0);
          selRef.current = null;
          dragFromRef.current = null;
          return;
        }
        case 'zoom-out':
          toggleZoom(null);
          return;
        case 'flip':
          redrawTransform((c) => {
            c.translate(BRAINY_CANVAS_WIDTH, 0);
            c.scale(-1, 1);
          });
          return;
        case 'upside-down':
          redrawTransform((c) => {
            c.translate(BRAINY_CANVAS_WIDTH, BRAINY_CANVAS_HEIGHT);
            c.rotate(Math.PI);
          });
          return;
        case 'invert':
          redrawTransform((c) => {
            c.filter = 'invert(1)';
          });
          return;
        case 'surprise-color': {
          const arr = new Uint32Array(1);
          globalThis.crypto?.getRandomValues(arr);
          const hex = ((arr[0] ?? 123456) & 0xffffff)
            .toString(16)
            .padStart(6, '0')
            .toUpperCase();
          setColor(`#${hex}`);
          return;
        }
        case 'help':
          setMessage(activeDef.help);
          return;
      }
    },
    [
      activeDef.help,
      createSelectionFromPath,
      handleAskClear,
      handleSave,
      redrawTransform,
      settleAll,
      stepHistory,
      toggleZoom,
    ],
  );

  const MENU_CONFIG: readonly {
    name: string;
    items: readonly { id: string; label: string }[];
  }[] = [
    {
      name: 'File',
      items: [
        { id: 'new', label: 'New picture' },
        { id: 'save', label: 'Save' },
      ],
    },
    {
      name: 'Edit',
      items: [
        { id: 'undo', label: 'Undo' },
        { id: 'redo', label: 'Redo' },
        { id: 'select-all', label: 'Select all' },
        { id: 'delete-selected', label: 'Delete selected' },
      ],
    },
    { name: 'View', items: [{ id: 'zoom-out', label: 'Zoom out to normal' }] },
    {
      name: 'Picture',
      items: [
        { id: 'flip', label: 'Flip' },
        { id: 'upside-down', label: 'Turn upside down' },
        { id: 'invert', label: 'Swap to opposite colors' },
        { id: 'clear', label: 'Clear picture' },
      ],
    },
    { name: 'Colors', items: [{ id: 'surprise-color', label: 'Surprise color' }] },
    { name: 'Help', items: [{ id: 'help', label: 'What does this tool do?' }] },
  ];

  const liveDotPx = Math.max(6, Math.min(34, size * 0.72));

  return (
    <div className={styles.page}>
      <FlowingAuraBackdrop theme="studio-pastel" />
      <header ref={headerRef} className={styles.header}>
        <Link to="/" className={styles.backBtn}>
          ← Back
        </Link>
        <h1 className={styles.title}>Brainy Paint</h1>

        <nav aria-label="Menus" className={styles.menuBar}>
          {MENU_CONFIG.map((m) => {
            const isOpen = openMenu === m.name;
            return (
              <div key={m.name} className={styles.menuWrap}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu(isOpen ? '' : m.name)}
                  className={`${styles.menuBtn} ${isOpen ? styles.menuBtnOpen : ''}`}
                >
                  {m.name}
                </button>
                {isOpen ? (
                  <div className={styles.menuPopup} role="menu">
                    {m.items.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        role="menuitem"
                        onClick={() => runMenuAction(it.id)}
                        className={styles.menuItem}
                      >
                        {it.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        {message ? (
          <span role="status" aria-live="polite" className={styles.status}>
            {message}
          </span>
        ) : null}

        <button
          type="button"
          aria-pressed={soundOn}
          onClick={handleToggleSound}
          className={`${styles.soundBtn} ${soundOn ? styles.soundBtnOn : ''}`}
          aria-label={soundOn ? 'Sound on' : 'Sound off'}
        >
          {soundOn ? (
            <Volume2 size={18} strokeWidth={2.6} aria-hidden="true" />
          ) : (
            <VolumeX size={18} strokeWidth={2.6} aria-hidden="true" />
          )}
          <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            stepHistory('undo');
            paintAudio.playCue('undo');
            showMascot('oops', 'No worries! Try again!', 2200);
          }}
          className={styles.pillBtn}
        >
          <Undo2 size={18} strokeWidth={2.6} aria-hidden="true" />
          <span>Undo</span>
        </button>
        <button type="button" onClick={handleAskClear} className={styles.clearPillBtn}>
          Start over
        </button>
        <button type="button" onClick={handleSave} className={styles.saveBtn}>
          Save
        </button>
      </header>

      <div className={styles.workspace}>
        <nav aria-label="Tools" className={styles.toolGrid}>
          {BRAINY_TOOLS.map((t) => {
            const on = tool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  paintAudio.stopStroke();
                  paintAudio.playCue('selectTool');
                  settleAll();
                  setTextDraft(null);
                  setLoupe((prev) => ({ ...prev, visible: false }));
                  setTool(t.id);
                  setMessage('');
                  setOpenMenu('');
                  showMascot(
                    'curious',
                    TOOL_REACTIONS[t.id] ?? `Using ${t.label}!`,
                    2400,
                  );
                }}
                className={`${styles.toolBtn} ${on ? styles.toolBtnActive : ''}`}
              >
                <BrainyToolIcon tool={t.id} activeColor={color} selected={on} />
                <span className={styles.toolLabel}>{t.label}</span>
              </button>
            );
          })}
        </nav>

        <main ref={stageRef} className={styles.paperStage}>
          <canvas
            ref={canvasRef}
            width={BRAINY_CANVAS_WIDTH}
            height={BRAINY_CANVAS_HEIGHT}
            aria-label="Drawing paper"
            className={`${styles.canvas} ${tool === 'picker' ? styles.canvasPicker : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              paintAudio.stopStroke();
              if (tool === 'picker') {
                setLoupe((prev) => ({ ...prev, visible: false }));
              }
            }}
            onDoubleClick={() => {
              if (tool === 'pen' && penNodesRef.current.length > 0) {
                finishPenPath(false);
              }
            }}
          />

          {/* Floating Magnified Color Picker Loupe */}
          {tool === 'picker' && loupe.visible ? (
            <div
              className={styles.loupeWrap}
              style={{
                left: `${loupe.screenX}px`,
                top: `${loupe.screenY - 76}px`,
              }}
              aria-hidden="true"
            >
              <div className={styles.loupeRing} style={{ borderColor: loupe.hex }}>
                <canvas
                  ref={loupeCanvasRef}
                  width={LOUPE_SIZE}
                  height={LOUPE_SIZE}
                  className={styles.loupeCanvas}
                />
              </div>
              <span className={styles.loupeHex}>{loupe.hex}</span>
            </div>
          ) : null}

          {/* Floating Illustrator Pen Controls */}
          {penActive ? (
            <div className={styles.penBar} role="toolbar" aria-label="Pen curve controls">
              <button
                type="button"
                onClick={() => finishPenPath(false)}
                className={styles.penDoneBtn}
              >
                <Check size={18} strokeWidth={3} aria-hidden="true" />
                <span>Finish path</span>
              </button>
              <button
                type="button"
                onClick={cancelPenPath}
                className={styles.penCancelBtn}
              >
                <X size={18} strokeWidth={2.8} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          ) : null}

          {/* Inline On-Canvas Text Box (replaces footer "Your word") */}
          {textDraft ? (
            <div
              className={styles.inlineTextBox}
              style={{
                left: `${textDraft.leftPct}%`,
                top: `${textDraft.topPct}%`,
              }}
            >
              <input
                type="text"
                autoFocus
                maxLength={28}
                aria-label="Type your words on the paper"
                placeholder="Type here..."
                value={textDraft.value}
                onChange={(e) =>
                  setTextDraft((prev) =>
                    prev ? { ...prev, value: e.target.value } : null,
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitInlineText();
                  } else if (e.key === 'Escape') {
                    setTextDraft(null);
                  }
                }}
                style={{ color }}
                className={styles.inlineTextInput}
              />
              <button
                type="button"
                aria-label="Place words"
                onClick={commitInlineText}
                className={styles.inlinePlaceBtn}
              >
                <Check size={18} strokeWidth={3} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Cancel words"
                onClick={() => setTextDraft(null)}
                className={styles.inlineCancelBtn}
              >
                <X size={18} strokeWidth={2.8} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {confirming ? (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Start over?"
              className={styles.confirmCard}
            >
              <strong className={styles.confirmTitle}>Clear your picture?</strong>
              <div className={styles.confirmActions}>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className={styles.keepBtn}
                >
                  Keep it
                </button>
                <button
                  type="button"
                  onClick={handleClearConfirmed}
                  className={styles.confirmClearBtn}
                >
                  Clear it
                </button>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      <footer className={styles.footer}>
        <div role="group" aria-label="Colors" className={styles.colorGrid}>
          {BRAINY_PAINT_COLORS.map((c, idx) => {
            const on = color.toUpperCase() === c.hex.toUpperCase();
            return (
              <button
                key={c.name}
                type="button"
                aria-label={c.name}
                aria-pressed={on}
                onClick={() => {
                  setColor(c.hex);
                  paintAudio.playCue('selectColor', idx);
                  if (tool === 'eraser') setTool('brush');
                  showMascot('cheer', `${c.name}! Pretty!`, 1800);
                }}
                className={`${styles.colorBtn} ${on ? styles.colorBtnActive : ''}`}
                style={{ backgroundColor: c.hex }}
              >
                {on ? (
                  <Check
                    size={18}
                    strokeWidth={3.5}
                    color={
                      c.name === 'White' ||
                      c.name === 'Yellow' ||
                      c.name === 'Light yellow' ||
                      c.name === 'Peach'
                        ? '#192B3A'
                        : '#FFFFFF'
                    }
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Variable Brush Size Control with − / + and Live Preview Dot */}
        <div role="group" aria-label="Size" className={styles.sizeControl}>
          <button
            type="button"
            aria-label="Smaller brush"
            onClick={() => {
              const next = clampBrushSize(size - BRAINY_BRUSH_STEP);
              setSize(next);
              paintAudio.playCue('stepSize', next / 6 - 4);
            }}
            disabled={size <= BRAINY_MIN_BRUSH_SIZE}
            className={styles.stepperBtn}
          >
            <Minus size={20} strokeWidth={3} aria-hidden="true" />
          </button>

          <div className={styles.sizePreviewBox} aria-label={`Brush size ${size}`}>
            <span
              className={styles.liveDot}
              style={{
                width: `${liveDotPx}px`,
                height: `${liveDotPx}px`,
                backgroundColor: color,
              }}
            />
            <span className={styles.sizeReadout}>{size}</span>
          </div>

          <button
            type="button"
            aria-label="Bigger brush"
            onClick={() => {
              const next = clampBrushSize(size + BRAINY_BRUSH_STEP);
              setSize(next);
              paintAudio.playCue('stepSize', next / 6 - 4);
            }}
            disabled={size >= BRAINY_MAX_BRUSH_SIZE}
            className={styles.stepperBtn}
          >
            <Plus size={20} strokeWidth={3} aria-hidden="true" />
          </button>

          <div className={styles.quickSizeRow}>
            {BRAINY_QUICK_SIZES.map((q) => (
              <button
                key={q.label}
                type="button"
                aria-label={q.label}
                aria-pressed={size === q.px}
                onClick={() => {
                  setSize(q.px);
                  paintAudio.playCue('stepSize', q.px / 6 - 4);
                }}
                className={`${styles.quickSizeBtn} ${size === q.px ? styles.quickSizeActive : ''}`}
              >
                <span
                  className={styles.quickDot}
                  style={{
                    width: Math.round(q.px * 0.65) + 4,
                    height: Math.round(q.px * 0.65) + 4,
                  }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-pressed={filled}
          onClick={() => setFilled((prev) => !prev)}
          className={`${styles.filledBtn} ${filled ? styles.filledBtnOn : ''}`}
        >
          {filled ? 'Shapes: filled' : 'Shapes: outline'}
        </button>

        <BrainyPaintMascot
          mood={mood}
          message={mascotMsg}
          activeTool={tool}
          activeColor={color}
          onTap={handleTapBrainy}
        />
      </footer>

      <div className={styles.bottomBar}>
        <span>{activeDef.help}</span>
        <span ref={posElRef} className={styles.coords} />
      </div>
    </div>
  );
}
