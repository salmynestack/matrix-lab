/**
 * Flowchart SVG sederhana dengan simbol standar:
 * terminal (oval), proses (persegi), input/output (jajar genjang), keputusan (belah ketupat),
 * dan subproses/pemanggilan rekursif (persegi dengan garis ganda di sisi).
 */
type NodeType = 'terminal' | 'process' | 'io' | 'decision' | 'subroutine';

interface FlowNode {
  id: string;
  type: NodeType;
  x: number; // pusat
  y: number; // pusat
  w: number;
  h: number;
  text: string;
  accent?: string;
}

interface FlowEdge {
  points: [number, number][];
  label?: string;
  labelAt?: [number, number];
}

function NodeShape({ n }: { n: FlowNode }) {
  const left = n.x - n.w / 2;
  const top = n.y - n.h / 2;
  const stroke = n.accent ?? '#202520';
  const common = { fill: '#ffffff', stroke, strokeWidth: 1.3 };
  let shape;
  switch (n.type) {
    case 'terminal':
      shape = <rect x={left} y={top} width={n.w} height={n.h} rx={n.h / 2} {...common} />;
      break;
    case 'io': {
      const s = 12;
      shape = (
        <polygon points={`${left + s},${top} ${left + n.w},${top} ${left + n.w - s},${top + n.h} ${left},${top + n.h}`} {...common} />
      );
      break;
    }
    case 'decision':
      shape = <polygon points={`${n.x},${top} ${left + n.w},${n.y} ${n.x},${top + n.h} ${left},${n.y}`} {...common} />;
      break;
    case 'subroutine':
      shape = (
        <g>
          <rect x={left} y={top} width={n.w} height={n.h} {...common} />
          <line x1={left + 8} y1={top} x2={left + 8} y2={top + n.h} stroke={stroke} strokeWidth={1.3} />
          <line x1={left + n.w - 8} y1={top} x2={left + n.w - 8} y2={top + n.h} stroke={stroke} strokeWidth={1.3} />
        </g>
      );
      break;
    default:
      shape = <rect x={left} y={top} width={n.w} height={n.h} rx={3} {...common} />;
  }
  const lines = n.text.split('\n');
  const lh = 13;
  return (
    <g>
      {shape}
      <text
        x={n.x}
        y={n.y - ((lines.length - 1) * lh) / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={11}
        fontFamily="IBM Plex Mono, monospace"
        fill="#202520"
      >
        {lines.map((l, i) => (
          <tspan key={i} x={n.x} dy={i === 0 ? 0 : lh}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

function Edge({ e, markerId }: { e: FlowEdge; markerId: string }) {
  const d = e.points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
  return (
    <g>
      <path d={d} fill="none" stroke="#686d67" strokeWidth={1.2} markerEnd={`url(#${markerId})`} />
      {e.label && e.labelAt && (
        <text x={e.labelAt[0]} y={e.labelAt[1]} fontSize={10.5} fontFamily="IBM Plex Sans, sans-serif" fill="#686d67">
          {e.label}
        </text>
      )}
    </g>
  );
}

function Flowchart({
  nodes,
  edges,
  width,
  height,
  title,
  id,
}: {
  nodes: FlowNode[];
  edges: FlowEdge[];
  width: number;
  height: number;
  title: string;
  id: string;
}) {
  const markerId = `arrow-${id}`;
  return (
    <figure className="m-0">
      <div className="overflow-x-auto rounded-md border border-line bg-surface p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          role="img"
          aria-label={title}
          style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
        >
          <defs>
            <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#686d67" />
            </marker>
          </defs>
          {edges.map((e, i) => (
            <Edge key={i} e={e} markerId={markerId} />
          ))}
          {nodes.map((n) => (
            <NodeShape key={n.id} n={n} />
          ))}
        </svg>
      </div>
      <figcaption className="mt-2 text-[0.84rem] text-ink-2">{title}</figcaption>
    </figure>
  );
}

const G = '#365849';
const C = '#b66a38';

/** Flowchart Standard Matrix Multiplication (urutan perulangan i → k → j). */
export function StandardFlowchart() {
  const X = 260;
  const R = 470;
  const nodes: FlowNode[] = [
    { id: 'start', type: 'terminal', x: X, y: 28, w: 120, h: 32, text: 'Mulai' },
    { id: 'in', type: 'io', x: X, y: 82, w: 210, h: 36, text: 'Input A (a×b), B (b×c)' },
    { id: 'dim', type: 'decision', x: X, y: 148, w: 170, h: 62, text: 'kolom A =\nbaris B?' },
    { id: 'err', type: 'io', x: R, y: 148, w: 170, h: 36, text: 'Galat: dimensi\ntidak kompatibel' },
    { id: 'end0', type: 'terminal', x: R, y: 206, w: 100, h: 30, text: 'Selesai' },
    { id: 'init', type: 'process', x: X, y: 214, w: 200, h: 32, text: 'C ← matriks nol a×c', accent: G },
    { id: 'i0', type: 'process', x: X, y: 266, w: 100, h: 30, text: 'i ← 0' },
    { id: 'ia', type: 'decision', x: X, y: 330, w: 120, h: 56, text: 'i < a ?' },
    { id: 'out', type: 'io', x: R, y: 330, w: 130, h: 34, text: 'Output C' },
    { id: 'end', type: 'terminal', x: R, y: 388, w: 100, h: 30, text: 'Selesai' },
    { id: 'k0', type: 'process', x: X, y: 396, w: 100, h: 30, text: 'k ← 0' },
    { id: 'kb', type: 'decision', x: X, y: 462, w: 120, h: 56, text: 'k < b ?' },
    { id: 'iinc', type: 'process', x: R, y: 462, w: 110, h: 30, text: 'i ← i + 1' },
    { id: 'j0', type: 'process', x: X, y: 528, w: 100, h: 30, text: 'j ← 0' },
    { id: 'jc', type: 'decision', x: X, y: 594, w: 120, h: 56, text: 'j < c ?' },
    { id: 'kinc', type: 'process', x: R, y: 594, w: 110, h: 30, text: 'k ← k + 1' },
    { id: 'body', type: 'process', x: X, y: 664, w: 300, h: 36, text: 'C[i][j] ← C[i][j] + A[i][k] · B[k][j]', accent: G },
    { id: 'jinc', type: 'process', x: X, y: 722, w: 110, h: 30, text: 'j ← j + 1' },
  ];
  const v = (a: number, b: number): [number, number][] => [
    [X, a],
    [X, b],
  ];
  const edges: FlowEdge[] = [
    { points: v(44, 64) },
    { points: v(100, 117) },
    { points: v(179, 198), label: 'Ya', labelAt: [X + 6, 192] },
    {
      points: [
        [X + 85, 148],
        [R - 85, 148],
      ],
      label: 'Tidak',
      labelAt: [X + 92, 141],
    },
    {
      points: [
        [R, 166],
        [R, 191],
      ],
    },
    { points: v(230, 251) },
    { points: v(281, 302) },
    { points: v(358, 381), label: 'Ya', labelAt: [X + 6, 374] },
    {
      points: [
        [X + 60, 330],
        [R - 65, 330],
      ],
      label: 'Tidak',
      labelAt: [X + 68, 323],
    },
    {
      points: [
        [R, 347],
        [R, 373],
      ],
    },
    { points: v(411, 434) },
    { points: v(490, 513), label: 'Ya', labelAt: [X + 6, 506] },
    {
      points: [
        [X + 60, 462],
        [R - 55, 462],
      ],
      label: 'Tidak',
      labelAt: [X + 68, 455],
    },
    {
      points: [
        [R + 55, 462],
        [590, 462],
        [590, 292],
        [X, 292],
        [X, 302],
      ],
    },
    { points: v(543, 566) },
    { points: v(622, 646), label: 'Ya', labelAt: [X + 6, 638] },
    {
      points: [
        [X + 60, 594],
        [R - 55, 594],
      ],
      label: 'Tidak',
      labelAt: [X + 68, 587],
    },
    {
      points: [
        [R + 55, 594],
        [575, 594],
        [575, 422],
        [X, 422],
        [X, 434],
      ],
    },
    { points: v(682, 707) },
    {
      points: [
        [X - 55, 722],
        [90, 722],
        [90, 554],
        [X, 554],
        [X, 566],
      ],
    },
  ];
  return (
    <Flowchart
      id="std"
      nodes={nodes}
      edges={edges}
      width={610}
      height={750}
      title="Flowchart Standard Matrix Multiplication (iteratif, urutan i → k → j)"
    />
  );
}

/** Flowchart pembungkus Strassen: validasi, padding, rekursi, cropping. */
export function StrassenWrapperFlowchart() {
  const X = 150;
  const nodes: FlowNode[] = [
    { id: 's', type: 'terminal', x: X, y: 28, w: 120, h: 32, text: 'Mulai' },
    { id: 'in', type: 'io', x: X, y: 82, w: 230, h: 36, text: 'Input A (a×b), B (b×c)' },
    { id: 'val', type: 'process', x: X, y: 140, w: 240, h: 36, text: 'Validasi dimensi\ndan nilai berhingga' },
    { id: 'size', type: 'process', x: X, y: 204, w: 260, h: 48, text: 'persegi: n′ = 2^⌈log₂ n⌉\npersegi panjang: blok t × t' },
    { id: 'pad', type: 'process', x: X, y: 268, w: 240, h: 32, text: 'Zero-padding A, B', accent: C },
    { id: 'rec', type: 'subroutine', x: X, y: 326, w: 260, h: 40, text: 'STRASSEN(A′, B′, n′)\nper blok, jumlahkan hasil', accent: C },
    { id: 'crop', type: 'process', x: X, y: 388, w: 240, h: 32, text: 'Crop C′ menjadi a × c', accent: C },
    { id: 'out', type: 'io', x: X, y: 442, w: 130, h: 34, text: 'Output C' },
    { id: 'e', type: 'terminal', x: X, y: 496, w: 120, h: 32, text: 'Selesai' },
  ];
  const v = (a: number, b: number): FlowEdge => ({
    points: [
      [X, a],
      [X, b],
    ],
  });
  const edges = [v(44, 64), v(100, 122), v(158, 180), v(228, 252), v(284, 306), v(346, 372), v(404, 425), v(459, 480)];
  return (
    <Flowchart
      id="strw"
      nodes={nodes}
      edges={edges}
      width={300}
      height={520}
      title="Pembungkus Strassen: padding dan cropping termasuk biaya algoritma"
    />
  );
}

/** Flowchart fungsi rekursif STRASSEN(A, B, n). */
export function StrassenFlowchart() {
  const X = 190;
  const R = 420;
  const nodes: FlowNode[] = [
    { id: 's', type: 'terminal', x: X, y: 28, w: 190, h: 32, text: 'STRASSEN(A, B, n)' },
    { id: 'base', type: 'decision', x: X, y: 96, w: 140, h: 60, text: 'n = 1 ?' },
    { id: 'mul', type: 'process', x: R, y: 96, w: 160, h: 32, text: 'C ← A[0]·B[0]' },
    { id: 'ret1', type: 'terminal', x: R, y: 152, w: 140, h: 30, text: 'Kembalikan C' },
    {
      id: 'split',
      type: 'process',
      x: X,
      y: 172,
      w: 300,
      h: 44,
      text: 'Bagi A dan B menjadi kuadran\nA11 A12 A21 A22, B11 B12 B21 B22',
      accent: C,
    },
    { id: 'ops', type: 'process', x: X, y: 236, w: 300, h: 32, text: '10 penjumlahan/pengurangan operand' },
    {
      id: 'rec',
      type: 'subroutine',
      x: X,
      y: 326,
      w: 340,
      h: 100,
      text: 'M1 ← STRASSEN(A11+A22, B11+B22, n/2)\nM2 ← STRASSEN(A21+A22, B11, n/2)\nM3 ← STRASSEN(A11, B12−B22, n/2)\nM4 ← STRASSEN(A22, B21−B11, n/2)\nM5 ← STRASSEN(A11+A12, B22, n/2)\nM6 ← STRASSEN(A21−A11, B11+B12, n/2)\nM7 ← STRASSEN(A12−A22, B21+B22, n/2)',
      accent: C,
    },
    {
      id: 'comb',
      type: 'process',
      x: X,
      y: 432,
      w: 300,
      h: 70,
      text: 'C11 ← M1 + M4 − M5 + M7\nC12 ← M3 + M5\nC21 ← M2 + M4\nC22 ← M1 − M2 + M3 + M6',
    },
    { id: 'merge', type: 'process', x: X, y: 500, w: 260, h: 32, text: 'Gabungkan C11, C12, C21, C22' },
    { id: 'ret', type: 'terminal', x: X, y: 554, w: 140, h: 30, text: 'Kembalikan C' },
  ];
  const v = (a: number, b: number): FlowEdge => ({
    points: [
      [X, a],
      [X, b],
    ],
  });
  const edges: FlowEdge[] = [
    v(44, 66),
    {
      points: [
        [X + 70, 96],
        [R - 80, 96],
      ],
      label: 'Ya',
      labelAt: [X + 78, 89],
    },
    {
      points: [
        [R, 112],
        [R, 137],
      ],
    },
    { ...v(126, 150), label: 'Tidak', labelAt: [X + 6, 143] },
    v(194, 220),
    v(252, 276),
    v(376, 397),
    v(467, 484),
    v(516, 539),
  ];
  return (
    <Flowchart
      id="str"
      nodes={nodes}
      edges={edges}
      width={520}
      height={580}
      title="Flowchart fungsi rekursif STRASSEN (base case n = 1, tujuh pemanggilan rekursif)"
    />
  );
}
