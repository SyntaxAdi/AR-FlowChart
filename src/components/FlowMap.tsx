import type { Scenario } from '../types/scenario';

interface FlowMapProps {
  scenario: Scenario;
  currentNodeId: string;
  visitedIds: Set<string>;
  onSelectNode: (nodeId: string) => void;
}

const NODE_W = 228;
const NODE_H = 70;
const COL_GAP = 48;
const ROW_GAP = 38;
const PAD = 24;

export function wrapNodeTitle(title: string, maxChars = 26): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  lines.push(current);
  return lines;
}

export function FlowMap({ scenario, currentNodeId, visitedIds, onSelectNode }: FlowMapProps) {
  const maxCol = Math.max(...scenario.nodes.map((n) => n.col), 0);
  const maxRow = Math.max(...scenario.nodes.map((n) => n.row), 0);
  const width = PAD * 2 + (maxCol + 1) * NODE_W + maxCol * COL_GAP;
  const height = PAD * 2 + (maxRow + 1) * NODE_H + maxRow * ROW_GAP;

  const pos = (col: number, row: number) => ({
    x: PAD + col * (NODE_W + COL_GAP),
    y: PAD + row * (NODE_H + ROW_GAP),
  });

  const nodeMap = new Map(scenario.nodes.map((n) => [n.id, n]));

  return (
    <div>
      <div className="flowmap-legend">
        <span><span className="legend-dot" style={{ background: 'var(--accent)' }} />Current step</span>
        <span><span className="legend-dot" style={{ background: 'var(--yes)' }} />Yes branch / End action</span>
        <span><span className="legend-dot" style={{ background: 'var(--no)' }} />No branch</span>
      </div>
      <div className="flowmap-wrap">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${scenario.title} flowchart`}>
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" style={{ fill: 'var(--map-edge)' }} />
            </marker>
            <marker id="arrow-yes" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" style={{ fill: 'var(--yes)' }} />
            </marker>
            <marker id="arrow-no" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" style={{ fill: 'var(--no)' }} />
            </marker>
          </defs>

          {scenario.nodes.flatMap((from) =>
            from.options.map((opt) => {
              const to = nodeMap.get(opt.nextId);
              if (!to) return null;
              const p1 = pos(from.col, from.row);
              const p2 = pos(to.col, to.row);
              const x1 = p1.x + NODE_W / 2;
              const y1 = p1.y + NODE_H;
              const x2 = p2.x + NODE_W / 2;
              const y2 = p2.y;

              const isHorizontal = from.row === to.row;
              const d = isHorizontal
                ? `M ${from.col < to.col ? p1.x + NODE_W : p1.x} ${p1.y + NODE_H / 2} L ${from.col < to.col ? p2.x : p2.x + NODE_W} ${p2.y + NODE_H / 2}`
                : from.row > to.row
                  ? `M ${p1.x} ${p1.y + NODE_H / 2} C ${p1.x - 36} ${p1.y + NODE_H / 2}, ${p2.x + NODE_W + 24} ${p2.y + NODE_H / 2}, ${p2.x + NODE_W} ${p2.y + NODE_H / 2}`
                  : `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`;

              const stroke = opt.tone === 'yes' ? 'var(--yes)' : opt.tone === 'no' ? 'var(--no)' : 'var(--map-edge)';
              const marker = opt.tone === 'yes' ? 'url(#arrow-yes)' : opt.tone === 'no' ? 'url(#arrow-no)' : 'url(#arrow)';
              const label = opt.tone === 'yes' ? 'YES' : opt.tone === 'no' ? 'NO' : '';
              const lx = isHorizontal ? (p1.x + p2.x + NODE_W) / 2 : (x1 + x2) / 2;
              const ly = isHorizontal ? p1.y + NODE_H / 2 - 6 : (y1 + y2) / 2;

              return (
                <g key={`${from.id}->${to.id}-${opt.label}`}>
                  <path d={d} fill="none" style={{ stroke }} strokeWidth={2} strokeOpacity={0.85} markerEnd={marker} />
                  {label && (
                    <g>
                      <rect
                        x={lx - 18}
                        y={ly - 9}
                        width={36}
                        height={17}
                        rx={8.5}
                        style={{ fill: 'var(--surface)', stroke }}
                        strokeWidth={1.1}
                      />
                      <text
                        x={lx}
                        y={ly + 3}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={700}
                        style={{ fill: stroke, fontFamily: 'var(--font-mono)' }}
                      >
                        {label}
                      </text>
                    </g>
                  )}
                </g>
              );
            }),
          )}

          {scenario.nodes.map((node) => {
            const { x, y } = pos(node.col, node.row);
            const isCurrent = node.id === currentNodeId;
            const isVisited = visitedIds.has(node.id);
            const fill = isCurrent ? 'var(--map-node-current)' : isVisited ? 'var(--map-node-visited)' : 'var(--map-node-fill)';
            const stroke = isCurrent ? 'var(--accent)' : node.kind === 'end' ? 'var(--yes-border)' : isVisited ? 'var(--border-strong)' : 'var(--border)';
            const lines = wrapNodeTitle(node.title);
            const titleY = lines.length === 1 ? 44 : 37;

            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y})`}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectNode(node.id)}
              >
                <title>{node.title}</title>
                <rect
                  width={NODE_W}
                  height={NODE_H}
                  rx={11}
                  style={{ fill, stroke }}
                  strokeWidth={isCurrent ? 2.2 : 1.2}
                />
                <text
                  x={13}
                  y={20}
                  fontSize={9}
                  fontWeight={600}
                  letterSpacing="0.06em"
                  style={{ fill: isCurrent ? 'var(--accent)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                >
                  {node.kind.toUpperCase()}
                </text>
                <text
                  x={13}
                  y={titleY}
                  fontSize={12}
                  fontWeight={600}
                  style={{ fill: 'var(--text)', fontFamily: 'var(--font-sans)' }}
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={13} dy={i === 0 ? 0 : 15}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
