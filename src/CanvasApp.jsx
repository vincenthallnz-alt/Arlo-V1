import { useState, useRef, useEffect, useCallback } from 'react';
import {
  MousePointer2, Square, Circle, Minus, Type, Trash2, Copy,
  Eye, EyeOff, ChevronUp, ChevronDown,
  AlignLeft, AlignCenter, AlignRight, Italic, Bold
} from 'lucide-react';

// ─────────────────────────────────────────────────────────
// CANVAS — Stage 03 of the Poster Design Suite (v0.2 + Text)
// ─────────────────────────────────────────────────────────

const DISPLAY = "'Fraunces', 'Times New Roman', serif";
const BODY = "'Geist', 'Helvetica Neue', sans-serif";
const MONO = "'Geist Mono', 'Courier New', monospace";

const PAPER = '#F4F1EA';
const INK = '#1C1B19';
const ACCENT = '#8B2828';
const BORDER = 'rgba(28, 27, 25, 0.12)';
const BORDER_STRONG = 'rgba(28, 27, 25, 0.25)';

const ARTBOARD_W = 800;
const ARTBOARD_H = 1000;

// Curated fonts from Setter
const FONTS = {
  display: [
    'Fraunces', 'Playfair Display', 'DM Serif Display', 'Cormorant Garamond',
    'Bodoni Moda', 'Anton', 'Bebas Neue', 'Archivo Black',
    'Big Shoulders Display', 'Unbounded', 'Syne', 'Rozha One',
    'Abril Fatface', 'Yeseva One', 'Cinzel', 'Instrument Serif',
  ],
  body: [
    'Geist', 'Inter', 'Manrope', 'DM Sans', 'Work Sans',
    'Plus Jakarta Sans', 'Lora', 'Source Serif 4', 'Crimson Pro',
    'EB Garamond', 'Libre Baskerville', 'IBM Plex Sans', 'IBM Plex Serif',
  ],
};
const ALL_FONTS = [...FONTS.display, ...FONTS.body];

const TOOLS = [
  { id: 'select', icon: MousePointer2, label: 'Select', key: 'V' },
  { id: 'rect', icon: Square, label: 'Rectangle', key: 'R' },
  { id: 'ellipse', icon: Circle, label: 'Ellipse', key: 'O' },
  { id: 'line', icon: Minus, label: 'Line', key: 'L' },
  { id: 'text', icon: Type, label: 'Text', key: 'T' },
];

const DEFAULT_STYLE = {
  fill: '#8B2828',
  stroke: '#1C1B19',
  strokeWidth: 0,
  opacity: 1,
};

let nextId = 1;
const makeId = () => `obj_${nextId++}`;

function makeShape(type, x, y) {
  const base = { id: makeId(), type, visible: true, ...DEFAULT_STYLE };
  if (type === 'rect') {
    return { ...base, name: `Rectangle ${nextId}`, x, y, w: 0, h: 0 };
  }
  if (type === 'ellipse') {
    return { ...base, name: `Ellipse ${nextId}`, x, y, w: 0, h: 0 };
  }
  if (type === 'line') {
    return { ...base, name: `Line ${nextId}`, x1: x, y1: y, x2: x, y2: y, fill: 'none', strokeWidth: 2 };
  }
  if (type === 'text') {
    return {
      ...base,
      name: `Text ${nextId}`,
      x, y, w: 320, h: 80,
      text: 'Type something',
      fontFamily: 'Fraunces',
      fontSize: 56,
      fontWeight: 400,
      italic: false,
      align: 'left',
      tracking: 0, // letter-spacing in em * 1000
      leading: 1.1,
      fill: '#1C1B19',
      stroke: 'none',
      strokeWidth: 0,
    };
  }
}

// ── Build Google Fonts URL ───────────────────────────────
function buildFontsUrl() {
  const families = ALL_FONTS.map(f => `family=${f.replace(/ /g, '+')}:wght@300..900`);
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
}

// ── Main App ─────────────────────────────────────────────
export default function CanvasApp() {
  const [tool, setTool] = useState('select');
  const [objects, setObjects] = useState([
    { id: makeId(), type: 'rect', name: 'Background', visible: true,
      x: 0, y: 0, w: ARTBOARD_W, h: ARTBOARD_H,
      fill: '#F4F1EA', stroke: 'none', strokeWidth: 0, opacity: 1 },
    { id: makeId(), type: 'ellipse', name: 'Sun', visible: true,
      x: 220, y: 140, w: 360, h: 360,
      fill: '#D4B483', stroke: 'none', strokeWidth: 0, opacity: 1 },
    { id: makeId(), type: 'text', name: 'Title', visible: true,
      x: 80, y: 580, w: 640, h: 200,
      text: 'The quiet revolution\nof small things',
      fontFamily: 'Fraunces', fontSize: 72, fontWeight: 400,
      italic: false, align: 'left', tracking: -20, leading: 1,
      fill: '#1C1B19', stroke: 'none', strokeWidth: 0, opacity: 1 },
    { id: makeId(), type: 'rect', name: 'Title rule', visible: true,
      x: 80, y: 800, w: 80, h: 3,
      fill: '#8B2828', stroke: 'none', strokeWidth: 0, opacity: 1 },
    { id: makeId(), type: 'text', name: 'Issue line', visible: true,
      x: 80, y: 830, w: 640, h: 30,
      text: 'ISSUE 04 · SPRING 2026',
      fontFamily: 'Geist', fontSize: 13, fontWeight: 500,
      italic: false, align: 'left', tracking: 200, leading: 1,
      fill: '#1C1B19', stroke: 'none', strokeWidth: 0, opacity: 1 },
  ]);
  const [selectedId, setSelectedId] = useState(null);
  const [zoom, setZoom] = useState(0.7);
  const [editingId, setEditingId] = useState(null); // text being edited

  const selected = objects.find(o => o.id === selectedId) || null;
  const fontsUrl = buildFontsUrl();

  const updateObject = useCallback((id, patch) => {
    setObjects(prev => prev.map(o => o.id === id ? { ...o, ...patch } : o));
  }, []);

  const deleteObject = useCallback((id) => {
    setObjects(prev => prev.filter(o => o.id !== id));
    setSelectedId(s => s === id ? null : s);
  }, []);

  const duplicateObject = useCallback((id) => {
    const obj = objects.find(o => o.id === id);
    if (!obj) return;
    const copy = { ...obj, id: makeId(), name: `${obj.name} copy` };
    if (copy.x !== undefined) { copy.x += 20; copy.y += 20; }
    if (copy.x1 !== undefined) { copy.x1 += 20; copy.x2 += 20; copy.y1 += 20; copy.y2 += 20; }
    setObjects(prev => [...prev, copy]);
    setSelectedId(copy.id);
  }, [objects]);

  const reorder = useCallback((id, dir) => {
    setObjects(prev => {
      const idx = prev.findIndex(o => o.id === id);
      if (idx < 0) return prev;
      const target = dir === 'up' ? idx + 1 : idx - 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
      if (editingId) return;

      const map = { v: 'select', r: 'rect', o: 'ellipse', l: 'line', t: 'text' };
      if (map[e.key.toLowerCase()] && !e.metaKey && !e.ctrlKey) {
        setTool(map[e.key.toLowerCase()]);
        return;
      }

      if (selectedId) {
        if ((e.key === 'Delete' || e.key === 'Backspace') && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          deleteObject(selectedId);
        }
        if (e.key === 'd' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          duplicateObject(selectedId);
        }
      }
      if (e.key === 'Escape') {
        setSelectedId(null);
        setEditingId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, editingId, deleteObject, duplicateObject]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&family=Geist:wght@300..700&family=Geist+Mono:wght@300..600&display=swap');
        @import url('${fontsUrl}');
        body { margin: 0; overflow: hidden; }
        * { box-sizing: border-box; }
        input[type="range"] {
          -webkit-appearance: none;
          appearance: none;
          height: 2px;
          background: rgba(28, 27, 25, 0.2);
          outline: none;
          width: 100%;
        }
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 14px; height: 14px;
          background: ${INK};
          border-radius: 50%;
          cursor: pointer;
        }
        input[type="range"]::-moz-range-thumb {
          width: 14px; height: 14px;
          background: ${INK};
          border-radius: 50%;
          cursor: pointer;
          border: none;
        }
        input[type="color"] {
          -webkit-appearance: none;
          appearance: none;
          padding: 0;
          background: none;
        }
        input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
        input[type="color"]::-webkit-color-swatch { border: 1px solid rgba(28,27,25,0.2); }
        select {
          -webkit-appearance: none;
          appearance: none;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231C1B19' stroke-width='1.5'%3e%3cpolyline points='6 9 12 15 18 9'/%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 8px center;
          background-size: 12px;
          padding-right: 26px !important;
        }
        @keyframes ants {
          to { stroke-dashoffset: -8; }
        }
        .marching-ants {
          animation: ants 0.5s linear infinite;
        }
        .text-edit-area {
          background: transparent;
          border: none;
          outline: none;
          padding: 0;
          margin: 0;
          resize: none;
          width: 100%;
          height: 100%;
          overflow: hidden;
          display: block;
        }
      `}</style>

      <div style={{
        fontFamily: BODY,
        background: PAPER,
        color: INK,
        height: '100vh',
        display: 'grid',
        gridTemplateColumns: '60px 1fr 280px',
        gridTemplateRows: '52px 1fr',
        gridTemplateAreas: `
          "topbar topbar topbar"
          "tools  canvas right"
        `,
      }}>
        <TopBar zoom={zoom} setZoom={setZoom} />
        <ToolBar tool={tool} setTool={setTool} />
        <CanvasArea
          tool={tool} setTool={setTool}
          objects={objects} setObjects={setObjects}
          selectedId={selectedId} setSelectedId={setSelectedId}
          updateObject={updateObject}
          editingId={editingId} setEditingId={setEditingId}
          zoom={zoom}
        />
        <RightPanel
          objects={objects}
          selected={selected}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          updateObject={updateObject}
          deleteObject={deleteObject}
          duplicateObject={duplicateObject}
          reorder={reorder}
        />
      </div>
    </>
  );
}

// ── Top Bar ──────────────────────────────────────────────
function TopBar({ zoom, setZoom }) {
  return (
    <div style={{
      gridArea: 'topbar',
      borderBottom: `1px solid ${BORDER}`,
      background: PAPER,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 18px',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px' }}>
        <div style={{
          fontFamily: DISPLAY, fontSize: '22px', fontWeight: 400,
          letterSpacing: '-0.03em',
        }}>
          Canvas<em style={{ fontWeight: 300, color: ACCENT }}>.</em>
        </div>
        <div style={{
          fontSize: '9px', letterSpacing: '0.2em', textTransform: 'uppercase',
          opacity: 0.5,
        }}>
          Stage 03 · v0.2 with Text
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontFamily: MONO, fontSize: '11px', opacity: 0.55 }}>
          {ARTBOARD_W}×{ARTBOARD_H}
        </span>
        <div style={{ width: '1px', height: '14px', background: BORDER, margin: '0 6px' }} />
        <button onClick={() => setZoom(z => Math.max(0.1, z - 0.1))} style={iconBtn}>−</button>
        <span style={{ fontFamily: MONO, fontSize: '11px', minWidth: '46px', textAlign: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button onClick={() => setZoom(z => Math.min(3, z + 0.1))} style={iconBtn}>+</button>
        <button onClick={() => setZoom(0.7)} style={{ ...iconBtn, fontSize: '10px', padding: '0 10px', width: 'auto', letterSpacing: '0.1em' }}>FIT</button>
      </div>
    </div>
  );
}

// ── Tool Bar ─────────────────────────────────────────────
function ToolBar({ tool, setTool }) {
  return (
    <div style={{
      gridArea: 'tools',
      borderRight: `1px solid ${BORDER}`,
      background: PAPER,
      padding: '12px 0',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '4px',
    }}>
      {TOOLS.map(t => {
        const active = tool === t.id;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            title={`${t.label} (${t.key})`}
            style={{
              width: '40px',
              height: '40px',
              border: 'none',
              background: active ? INK : 'transparent',
              color: active ? PAPER : INK,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <Icon size={17} />
            <span style={{
              position: 'absolute',
              bottom: '3px',
              right: '4px',
              fontSize: '8px',
              fontFamily: MONO,
              opacity: 0.6,
            }}>{t.key}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Canvas Area ──────────────────────────────────────────
function CanvasArea({ tool, setTool, objects, setObjects, selectedId, setSelectedId, updateObject, editingId, setEditingId, zoom }) {
  const svgRef = useRef(null);
  const [dragState, setDragState] = useState(null);

  const toArtboard = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  };

  const onCanvasPointerDown = (e) => {
    if (editingId) return;
    if (e.target.dataset?.role === 'object') return;
    if (e.target.dataset?.role === 'handle') return;
    const { x, y } = toArtboard(e);

    if (tool === 'select') {
      setSelectedId(null);
      return;
    }

    // Text tool: click places a text box, then immediately go into edit mode
    if (tool === 'text') {
      const shape = makeShape('text', x, y);
      setObjects(prev => [...prev, shape]);
      setSelectedId(shape.id);
      setEditingId(shape.id);
      setTool('select');
      return;
    }

    // Drawing modes
    const shape = makeShape(tool, x, y);
    setObjects(prev => [...prev, shape]);
    setSelectedId(shape.id);
    setDragState({ mode: 'create', id: shape.id, startX: x, startY: y, type: tool });
  };

  const onObjectPointerDown = (e, obj) => {
    e.stopPropagation();
    if (editingId === obj.id) return;
    setSelectedId(obj.id);
    if (tool !== 'select') return;
    const { x, y } = toArtboard(e);
    setDragState({ mode: 'move', id: obj.id, startX: x, startY: y, orig: { ...obj } });
  };

  const onObjectDoubleClick = (e, obj) => {
    e.stopPropagation();
    if (obj.type === 'text') {
      setSelectedId(obj.id);
      setEditingId(obj.id);
    }
  };

  const onHandlePointerDown = (e, obj, handle) => {
    e.stopPropagation();
    const { x, y } = toArtboard(e);
    setDragState({
      mode: 'resize', id: obj.id, handle,
      startX: x, startY: y, orig: { ...obj },
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const onMove = (e) => {
      const { x, y } = toArtboard(e);
      const dx = x - dragState.startX;
      const dy = y - dragState.startY;

      if (dragState.mode === 'create') {
        if (dragState.type === 'line') {
          updateObject(dragState.id, { x2: x, y2: y });
        } else {
          const w = x - dragState.startX;
          const h = y - dragState.startY;
          updateObject(dragState.id, {
            x: w < 0 ? x : dragState.startX,
            y: h < 0 ? y : dragState.startY,
            w: Math.abs(w),
            h: Math.abs(h),
          });
        }
      }

      if (dragState.mode === 'move') {
        const o = dragState.orig;
        if (o.x !== undefined) {
          updateObject(dragState.id, { x: o.x + dx, y: o.y + dy });
        } else if (o.x1 !== undefined) {
          updateObject(dragState.id, {
            x1: o.x1 + dx, y1: o.y1 + dy,
            x2: o.x2 + dx, y2: o.y2 + dy,
          });
        }
      }

      if (dragState.mode === 'resize') {
        const o = dragState.orig;
        const h = dragState.handle;
        let nx = o.x, ny = o.y, nw = o.w, nh = o.h;
        if (h.includes('e')) nw = Math.max(1, o.w + dx);
        if (h.includes('s')) nh = Math.max(1, o.h + dy);
        if (h.includes('w')) { nx = o.x + dx; nw = Math.max(1, o.w - dx); }
        if (h.includes('n')) { ny = o.y + dy; nh = Math.max(1, o.h - dy); }
        updateObject(dragState.id, { x: nx, y: ny, w: nw, h: nh });
      }
    };

    const onUp = () => {
      if (dragState.mode === 'create') {
        setObjects(prev => {
          const o = prev.find(p => p.id === dragState.id);
          if (!o) return prev;
          if (o.type === 'line') {
            const dist = Math.hypot(o.x2 - o.x1, o.y2 - o.y1);
            if (dist < 2) return prev.filter(p => p.id !== dragState.id);
          } else if (o.w < 2 || o.h < 2) {
            return prev.filter(p => p.id !== dragState.id);
          }
          return prev;
        });
        setTool('select');
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragState, updateObject, setObjects, setTool]);

  const cursor = tool === 'select' ? 'default' : tool === 'text' ? 'text' : 'crosshair';

  return (
    <div style={{
      gridArea: 'canvas',
      background: '#E5DFD0',
      backgroundImage: `radial-gradient(circle, rgba(28,27,25,0.08) 1px, transparent 1px)`,
      backgroundSize: '20px 20px',
      overflow: 'auto',
      position: 'relative',
      cursor,
    }}>
      <div style={{
        minWidth: '100%',
        minHeight: '100%',
        padding: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          width: ARTBOARD_W * zoom,
          height: ARTBOARD_H * zoom,
          boxShadow: '0 24px 56px rgba(28,27,25,0.18), 0 4px 12px rgba(28,27,25,0.08)',
          flexShrink: 0,
          position: 'relative',
        }}>
          <svg
            ref={svgRef}
            width={ARTBOARD_W * zoom}
            height={ARTBOARD_H * zoom}
            viewBox={`0 0 ${ARTBOARD_W} ${ARTBOARD_H}`}
            onPointerDown={onCanvasPointerDown}
            style={{ display: 'block', background: '#FFFFFF', userSelect: 'none' }}
          >
            {objects.map(obj => (
              <ObjectRenderer
                key={obj.id}
                obj={obj}
                isEditing={editingId === obj.id}
                onPointerDown={(e) => onObjectPointerDown(e, obj)}
                onDoubleClick={(e) => onObjectDoubleClick(e, obj)}
              />
            ))}
            {selectedId && !editingId && (() => {
              const obj = objects.find(o => o.id === selectedId);
              if (!obj || !obj.visible) return null;
              return <SelectionOverlay obj={obj} onHandleDown={onHandlePointerDown} />;
            })()}
          </svg>

          {/* Inline text editor overlay (HTML, positioned over the SVG) */}
          {editingId && (() => {
            const obj = objects.find(o => o.id === editingId);
            if (!obj || obj.type !== 'text') return null;
            return (
              <TextEditor
                obj={obj}
                zoom={zoom}
                onChange={(text) => updateObject(obj.id, { text })}
                onDone={() => setEditingId(null)}
              />
            );
          })()}
        </div>
      </div>

      <div style={{
        position: 'absolute',
        bottom: '14px',
        left: '14px',
        fontFamily: MONO,
        fontSize: '10px',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        opacity: 0.55,
        background: PAPER,
        padding: '6px 10px',
        border: `1px solid ${BORDER}`,
      }}>
        {editingId
          ? 'Editing text · Click outside to finish'
          : tool === 'select'
            ? 'Click to select · Double-click text to edit'
            : tool === 'text'
              ? 'Click anywhere to place text'
              : `Drag on canvas to draw a ${tool}`}
      </div>
    </div>
  );
}

// ── Object Renderer ──────────────────────────────────────
function ObjectRenderer({ obj, isEditing, onPointerDown, onDoubleClick }) {
  if (!obj.visible) return null;

  const common = {
    'data-role': 'object',
    onPointerDown,
    onDoubleClick,
    style: { cursor: 'move' },
    fill: obj.fill === 'none' ? 'none' : obj.fill,
    stroke: obj.strokeWidth > 0 ? obj.stroke : 'none',
    strokeWidth: obj.strokeWidth,
    opacity: obj.opacity,
  };

  if (obj.type === 'rect') {
    return <rect x={obj.x} y={obj.y} width={obj.w} height={obj.h} {...common} />;
  }
  if (obj.type === 'ellipse') {
    return <ellipse cx={obj.x + obj.w / 2} cy={obj.y + obj.h / 2} rx={obj.w / 2} ry={obj.h / 2} {...common} />;
  }
  if (obj.type === 'line') {
    return <line x1={obj.x1} y1={obj.y1} x2={obj.x2} y2={obj.y2}
      data-role="object" onPointerDown={onPointerDown}
      stroke={obj.stroke} strokeWidth={Math.max(1, obj.strokeWidth)}
      opacity={obj.opacity} style={{ cursor: 'move' }}
      strokeLinecap="round" />;
  }
  if (obj.type === 'text') {
    if (isEditing) return null; // hide the SVG version while editing in HTML overlay
    return <TextRenderer obj={obj} onPointerDown={onPointerDown} onDoubleClick={onDoubleClick} />;
  }
  return null;
}

// ── Text Renderer (SVG foreignObject for proper wrapping) ─
function TextRenderer({ obj, onPointerDown, onDoubleClick }) {
  return (
    <foreignObject
      x={obj.x} y={obj.y} width={obj.w} height={obj.h}
      data-role="object"
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      style={{ cursor: 'move', overflow: 'visible' }}
      opacity={obj.opacity}
    >
      <div
        xmlns="http://www.w3.org/1999/xhtml"
        style={{
          fontFamily: `'${obj.fontFamily}', sans-serif`,
          fontSize: `${obj.fontSize}px`,
          fontWeight: obj.fontWeight,
          fontStyle: obj.italic ? 'italic' : 'normal',
          color: obj.fill,
          textAlign: obj.align,
          letterSpacing: `${(obj.tracking / 1000)}em`,
          lineHeight: obj.leading,
          width: '100%',
          height: '100%',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          WebkitTextStroke: obj.strokeWidth > 0 ? `${obj.strokeWidth}px ${obj.stroke}` : 'none',
          userSelect: 'none',
        }}
      >
        {obj.text}
      </div>
    </foreignObject>
  );
}

// ── Inline Text Editor (HTML overlay) ────────────────────
function TextEditor({ obj, zoom, onChange, onDone }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    // Select all text on entry
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }, []);

  const onBlur = () => {
    const text = ref.current?.innerText ?? obj.text;
    onChange(text);
    onDone();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      ref.current?.blur();
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: obj.x * zoom,
        top: obj.y * zoom,
        width: obj.w * zoom,
        height: obj.h * zoom,
        outline: `2px solid ${ACCENT}`,
        outlineOffset: '2px',
      }}
    >
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onBlur={onBlur}
        onKeyDown={onKey}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          fontFamily: `'${obj.fontFamily}', sans-serif`,
          fontSize: `${obj.fontSize * zoom}px`,
          fontWeight: obj.fontWeight,
          fontStyle: obj.italic ? 'italic' : 'normal',
          color: obj.fill,
          textAlign: obj.align,
          letterSpacing: `${(obj.tracking / 1000)}em`,
          lineHeight: obj.leading,
          width: '100%',
          height: '100%',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          outline: 'none',
          background: 'transparent',
          padding: 0,
          margin: 0,
          cursor: 'text',
          opacity: obj.opacity,
        }}
      >
        {obj.text}
      </div>
    </div>
  );
}

// ── Selection Overlay ────────────────────────────────────
function SelectionOverlay({ obj, onHandleDown }) {
  if (obj.type === 'line') {
    return (
      <g pointerEvents="none">
        <line x1={obj.x1} y1={obj.y1} x2={obj.x2} y2={obj.y2}
          stroke={ACCENT} strokeWidth="1.5" strokeDasharray="4 4"
          className="marching-ants" />
        <Endpoint x={obj.x1} y={obj.y1} />
        <Endpoint x={obj.x2} y={obj.y2} />
      </g>
    );
  }

  const pad = 1;
  const x = obj.x - pad;
  const y = obj.y - pad;
  const w = obj.w + pad * 2;
  const h = obj.h + pad * 2;
  const handles = [
    { id: 'nw', cx: x, cy: y, cursor: 'nwse-resize' },
    { id: 'n',  cx: x + w / 2, cy: y, cursor: 'ns-resize' },
    { id: 'ne', cx: x + w, cy: y, cursor: 'nesw-resize' },
    { id: 'e',  cx: x + w, cy: y + h / 2, cursor: 'ew-resize' },
    { id: 'se', cx: x + w, cy: y + h, cursor: 'nwse-resize' },
    { id: 's',  cx: x + w / 2, cy: y + h, cursor: 'ns-resize' },
    { id: 'sw', cx: x, cy: y + h, cursor: 'nesw-resize' },
    { id: 'w',  cx: x, cy: y + h / 2, cursor: 'ew-resize' },
  ];

  return (
    <g>
      <rect x={x} y={y} width={w} height={h}
        fill="none" stroke={ACCENT} strokeWidth="1.5" strokeDasharray="4 4"
        className="marching-ants" pointerEvents="none" />
      {handles.map(h => (
        <rect
          key={h.id}
          data-role="handle"
          x={h.cx - 5} y={h.cy - 5} width="10" height="10"
          fill="#FFFFFF" stroke={ACCENT} strokeWidth="1.5"
          style={{ cursor: h.cursor }}
          onPointerDown={(e) => onHandleDown(e, obj, h.id)}
        />
      ))}
    </g>
  );
}

function Endpoint({ x, y }) {
  return <circle cx={x} cy={y} r="5" fill="#FFFFFF" stroke={ACCENT} strokeWidth="1.5" pointerEvents="none" />;
}

// ── Right Panel ──────────────────────────────────────────
function RightPanel({ objects, selected, selectedId, setSelectedId, updateObject, deleteObject, duplicateObject, reorder }) {
  return (
    <div style={{
      gridArea: 'right',
      borderLeft: `1px solid ${BORDER}`,
      background: PAPER,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <PropertiesPanel selected={selected} updateObject={updateObject} />
      <LayersPanel
        objects={objects}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        updateObject={updateObject}
        deleteObject={deleteObject}
        duplicateObject={duplicateObject}
        reorder={reorder}
      />
    </div>
  );
}

// ── Properties Panel ─────────────────────────────────────
function PropertiesPanel({ selected, updateObject }) {
  return (
    <div style={{
      borderBottom: `1px solid ${BORDER}`,
      padding: '16px 16px 18px',
      flex: '0 0 auto',
      maxHeight: '60%',
      overflow: 'auto',
    }}>
      <PanelHeader title="Properties" />
      {!selected && (
        <div style={{ fontSize: '12px', opacity: 0.5, marginTop: '12px', lineHeight: 1.5 }}>
          Nothing selected. Click an object on the canvas to edit its properties.
        </div>
      )}
      {selected && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '12px' }}>
          <Field label="Name">
            <TextInput value={selected.name} onChange={v => updateObject(selected.id, { name: v })} />
          </Field>

          {/* Position / Size */}
          {selected.x !== undefined ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <Field label="X">
                  <NumberInput value={selected.x} onChange={v => updateObject(selected.id, { x: v })} />
                </Field>
                <Field label="Y">
                  <NumberInput value={selected.y} onChange={v => updateObject(selected.id, { y: v })} />
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <Field label="W">
                  <NumberInput value={selected.w} onChange={v => updateObject(selected.id, { w: Math.max(1, v) })} />
                </Field>
                <Field label="H">
                  <NumberInput value={selected.h} onChange={v => updateObject(selected.id, { h: Math.max(1, v) })} />
                </Field>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <Field label="X1">
                  <NumberInput value={selected.x1} onChange={v => updateObject(selected.id, { x1: v })} />
                </Field>
                <Field label="Y1">
                  <NumberInput value={selected.y1} onChange={v => updateObject(selected.id, { y1: v })} />
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <Field label="X2">
                  <NumberInput value={selected.x2} onChange={v => updateObject(selected.id, { x2: v })} />
                </Field>
                <Field label="Y2">
                  <NumberInput value={selected.y2} onChange={v => updateObject(selected.id, { y2: v })} />
                </Field>
              </div>
            </>
          )}

          {/* TEXT-SPECIFIC PROPERTIES */}
          {selected.type === 'text' && (
            <>
              <div style={{
                margin: '4px 0 0', borderTop: `1px solid ${BORDER}`,
                paddingTop: '14px',
                display: 'flex', flexDirection: 'column', gap: '14px',
              }}>
                <Field label="Content">
                  <textarea
                    value={selected.text}
                    onChange={e => updateObject(selected.id, { text: e.target.value })}
                    rows={2}
                    style={{
                      width: '100%',
                      padding: '7px 9px',
                      border: `1px solid ${BORDER_STRONG}`,
                      background: 'transparent',
                      fontFamily: BODY,
                      fontSize: '12px',
                      color: INK,
                      outline: 'none',
                      resize: 'vertical',
                      minHeight: '48px',
                    }}
                  />
                </Field>

                <Field label="Font family">
                  <select
                    value={selected.fontFamily}
                    onChange={e => updateObject(selected.id, { fontFamily: e.target.value })}
                    style={selectStyle}
                  >
                    <optgroup label="Display">
                      {FONTS.display.map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Body">
                      {FONTS.body.map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </optgroup>
                  </select>
                </Field>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <Field label="Size">
                    <NumberInput value={selected.fontSize} onChange={v => updateObject(selected.id, { fontSize: Math.max(1, v) })} />
                  </Field>
                  <Field label="Weight">
                    <select
                      value={selected.fontWeight}
                      onChange={e => updateObject(selected.id, { fontWeight: +e.target.value })}
                      style={selectStyle}
                    >
                      {[300, 400, 500, 600, 700, 800, 900].map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field label="Alignment">
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[
                      { v: 'left', icon: AlignLeft },
                      { v: 'center', icon: AlignCenter },
                      { v: 'right', icon: AlignRight },
                    ].map(({ v, icon: Icon }) => (
                      <button
                        key={v}
                        onClick={() => updateObject(selected.id, { align: v })}
                        style={selected.align === v ? toggleActive : toggleInactive}
                      >
                        <Icon size={13} />
                      </button>
                    ))}
                    <button
                      onClick={() => updateObject(selected.id, { italic: !selected.italic })}
                      style={selected.italic ? toggleActive : toggleInactive}
                    >
                      <Italic size={12} />
                    </button>
                  </div>
                </Field>

                <Field label={`Tracking · ${selected.tracking > 0 ? '+' : ''}${(selected.tracking / 1000).toFixed(3)}em`}>
                  <input type="range" min="-50" max="500" value={selected.tracking}
                    onChange={e => updateObject(selected.id, { tracking: +e.target.value })} />
                </Field>

                <Field label={`Leading · ${selected.leading.toFixed(2)}`}>
                  <input type="range" min="0.8" max="2" step="0.05" value={selected.leading}
                    onChange={e => updateObject(selected.id, { leading: +e.target.value })} />
                </Field>
              </div>
            </>
          )}

          {/* Fill (text uses fill for color, no none-toggle) */}
          {selected.type !== 'line' && selected.type !== 'text' && (
            <Field label="Fill">
              <ColorRow
                value={selected.fill === 'none' ? '#000000' : selected.fill}
                isNone={selected.fill === 'none'}
                onChange={v => updateObject(selected.id, { fill: v })}
                onToggleNone={() => updateObject(selected.id, { fill: selected.fill === 'none' ? '#8B2828' : 'none' })}
              />
            </Field>
          )}

          {selected.type === 'text' && (
            <Field label="Color">
              <ColorRow
                value={selected.fill}
                onChange={v => updateObject(selected.id, { fill: v })}
              />
            </Field>
          )}

          {/* Stroke */}
          <Field label={selected.type === 'text' ? 'Outline' : 'Stroke'}>
            <ColorRow
              value={selected.stroke === 'none' ? '#1C1B19' : selected.stroke}
              isNone={selected.stroke === 'none'}
              onChange={v => updateObject(selected.id, { stroke: v })}
              onToggleNone={() => updateObject(selected.id, { stroke: selected.stroke === 'none' ? '#1C1B19' : 'none' })}
            />
          </Field>

          <Field label={`${selected.type === 'text' ? 'Outline' : 'Stroke'} width · ${selected.strokeWidth}px`}>
            <input type="range" min="0" max="40" value={selected.strokeWidth}
              onChange={e => updateObject(selected.id, { strokeWidth: +e.target.value })} />
          </Field>

          <Field label={`Opacity · ${Math.round(selected.opacity * 100)}%`}>
            <input type="range" min="0" max="1" step="0.01" value={selected.opacity}
              onChange={e => updateObject(selected.id, { opacity: +e.target.value })} />
          </Field>
        </div>
      )}
    </div>
  );
}

// ── Layers Panel ─────────────────────────────────────────
function LayersPanel({ objects, selectedId, setSelectedId, updateObject, deleteObject, duplicateObject, reorder }) {
  const ordered = [...objects].reverse();

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{ padding: '16px 16px 8px', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <PanelHeader title="Layers" />
          <span style={{ fontFamily: MONO, fontSize: '10px', opacity: 0.5 }}>
            {objects.length}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {ordered.map((obj) => {
          const active = obj.id === selectedId;
          const Icon = obj.type === 'rect' ? Square :
                       obj.type === 'ellipse' ? Circle :
                       obj.type === 'text' ? Type : Minus;
          return (
            <div
              key={obj.id}
              onClick={() => setSelectedId(obj.id)}
              style={{
                padding: '10px 16px',
                borderBottom: `1px solid ${BORDER}`,
                background: active ? INK : 'transparent',
                color: active ? PAPER : INK,
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              <button
                onClick={(e) => { e.stopPropagation(); updateObject(obj.id, { visible: !obj.visible }); }}
                style={{
                  background: 'none', border: 'none', padding: 0,
                  color: 'inherit', opacity: obj.visible ? 1 : 0.35, cursor: 'pointer',
                  display: 'flex',
                }}
              >
                {obj.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
              <Icon size={13} style={{ opacity: 0.7, flexShrink: 0 }} />
              <span style={{
                flex: 1,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                opacity: obj.visible ? 1 : 0.5,
              }}>
                {obj.name}
              </span>
            </div>
          );
        })}
        {objects.length === 0 && (
          <div style={{ padding: '20px 16px', fontSize: '12px', opacity: 0.5 }}>
            No layers yet. Pick a tool and start designing.
          </div>
        )}
      </div>

      <div style={{
        borderTop: `1px solid ${BORDER}`,
        padding: '8px 12px',
        display: 'flex',
        gap: '4px',
      }}>
        <ActionBtn disabled={!selectedId} onClick={() => selectedId && reorder(selectedId, 'up')} title="Bring forward">
          <ChevronUp size={14} />
        </ActionBtn>
        <ActionBtn disabled={!selectedId} onClick={() => selectedId && reorder(selectedId, 'down')} title="Send backward">
          <ChevronDown size={14} />
        </ActionBtn>
        <ActionBtn disabled={!selectedId} onClick={() => selectedId && duplicateObject(selectedId)} title="Duplicate (Cmd/Ctrl+D)">
          <Copy size={13} />
        </ActionBtn>
        <ActionBtn disabled={!selectedId} onClick={() => selectedId && deleteObject(selectedId)} title="Delete">
          <Trash2 size={13} />
        </ActionBtn>
      </div>
    </div>
  );
}

// ── Small bits ───────────────────────────────────────────
function PanelHeader({ title }) {
  return (
    <div style={{
      fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase',
      opacity: 0.55, fontWeight: 500,
    }}>{title}</div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div style={{
        fontSize: '9px', letterSpacing: '0.18em', textTransform: 'uppercase',
        opacity: 0.5, marginBottom: '6px',
      }}>{label}</div>
      {children}
    </div>
  );
}

function TextInput({ value, onChange }) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{
        width: '100%',
        padding: '7px 9px',
        border: `1px solid ${BORDER_STRONG}`,
        background: 'transparent',
        fontFamily: BODY,
        fontSize: '12px',
        color: INK,
        outline: 'none',
      }}
    />
  );
}

function NumberInput({ value, onChange }) {
  return (
    <input
      type="number"
      value={Math.round(value)}
      onChange={e => onChange(+e.target.value)}
      style={{
        width: '100%',
        padding: '7px 9px',
        border: `1px solid ${BORDER_STRONG}`,
        background: 'transparent',
        fontFamily: MONO,
        fontSize: '12px',
        color: INK,
        outline: 'none',
      }}
    />
  );
}

function ColorRow({ value, isNone, onChange, onToggleNone }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={isNone}
        style={{
          width: '32px', height: '32px',
          border: 'none', cursor: 'pointer',
          opacity: isNone ? 0.3 : 1,
        }}
      />
      <input
        type="text"
        value={isNone ? 'none' : value}
        onChange={e => onChange(e.target.value)}
        disabled={isNone}
        style={{
          flex: 1,
          padding: '7px 9px',
          border: `1px solid ${BORDER_STRONG}`,
          background: 'transparent',
          fontFamily: MONO,
          fontSize: '11px',
          textTransform: 'uppercase',
          color: INK,
          outline: 'none',
        }}
      />
      {onToggleNone && (
        <button
          onClick={onToggleNone}
          title={isNone ? 'Enable' : 'Set to none'}
          style={{
            padding: '7px 9px',
            border: `1px solid ${BORDER_STRONG}`,
            background: isNone ? INK : 'transparent',
            color: isNone ? PAPER : INK,
            cursor: 'pointer',
            fontFamily: MONO,
            fontSize: '10px',
            letterSpacing: '0.1em',
          }}
        >
          ⌀
        </button>
      )}
    </div>
  );
}

function ActionBtn({ children, onClick, disabled, title }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        flex: 1,
        padding: '8px',
        border: `1px solid ${BORDER}`,
        background: 'transparent',
        color: INK,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.35 : 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </button>
  );
}

const iconBtn = {
  width: '26px',
  height: '26px',
  border: `1px solid ${BORDER}`,
  background: 'transparent',
  color: INK,
  cursor: 'pointer',
  fontFamily: MONO,
  fontSize: '13px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const selectStyle = {
  width: '100%',
  padding: '7px 9px',
  border: `1px solid ${BORDER_STRONG}`,
  background: 'transparent',
  fontFamily: BODY,
  fontSize: '12px',
  color: INK,
  outline: 'none',
  cursor: 'pointer',
};

const toggleActive = {
  flex: 1,
  padding: '7px',
  background: INK,
  color: PAPER,
  border: 'none',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const toggleInactive = {
  flex: 1,
  padding: '7px',
  background: 'transparent',
  color: INK,
  border: `1px solid ${BORDER_STRONG}`,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};
