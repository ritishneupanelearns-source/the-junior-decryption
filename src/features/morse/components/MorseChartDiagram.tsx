import { MORSE_TREE_NODE_MAP, MORSE_TREE_NODES } from '../logic/morseCode';
import { MORSE_COPY } from '../logic/morseCopy';
import styles from './MorseChartDiagram.module.css';

interface MorseChartDiagramProps {
  activeChar: string | null;
  highlightedNodeIds: readonly string[];
  onSelectLetter: (letter: string) => void;
}

export function MorseChartDiagram({
  activeChar,
  highlightedNodeIds,
  onSelectLetter,
}: MorseChartDiagramProps) {
  const highlightedSet = new Set(highlightedNodeIds);

  return (
    <section
      className="squircle-shadow-wrap"
      aria-label="Interactive Receive Morse Chart"
    >
      <div className={`squircle-card ${styles.card}`}>
        <div className={styles.headerRow}>
          <p className={styles.chartInstruction}>{MORSE_COPY.chartInstruction}</p>
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={styles.legendDot} aria-hidden="true" /> Dot (•)
            </span>
            <span className={styles.legendItem}>
              <span className={styles.legendDash} aria-hidden="true" /> Dash (—)
            </span>
          </div>
        </div>

        <div className={styles.treeScroll}>
          <svg
            viewBox="0 -14 920 356"
            className={styles.treeSvg}
            role="group"
            aria-label="Receive Morse branching chart"
          >
            {/* Connecting orthogonal branches */}
            {MORSE_TREE_NODES.map((node) => {
              if (!node.parentId) {
                return null;
              }
              const parent = MORSE_TREE_NODE_MAP[node.parentId];
              if (!parent) {
                return null;
              }
              const edgeLit =
                highlightedSet.has(node.id) && highlightedSet.has(parent.id);
              const isStemBranch = parent.x !== node.x && parent.y !== node.y;
              const pathD = isStemBranch
                ? `M ${parent.x} ${parent.y} L ${parent.x} ${node.y} L ${node.x} ${node.y}`
                : `M ${parent.x} ${parent.y} L ${node.x} ${node.y}`;

              return (
                <g key={`edge-${parent.id}-${node.id}`}>
                  <path
                    d={pathD}
                    fill="none"
                    className={edgeLit ? styles.edgeActive : styles.edge}
                  />
                  {/* Explicit branch junction marker where R leaves the A–W stem */}
                  {isStemBranch ? (
                    <circle
                      cx={parent.x}
                      cy={node.y}
                      r={5}
                      className={edgeLit ? styles.junctionActive : styles.junction}
                    />
                  ) : null}
                </g>
              );
            })}

            {/* Clickable Nodes */}
            {MORSE_TREE_NODES.map((node) => {
              const isOnActivePath = highlightedSet.has(node.id);
              const isTargetNode = activeChar === node.id;

              if (node.kind === 'start') {
                return (
                  <g key={node.id}>
                    <polygon
                      points="425,20 432,35 449,37 436,48 439,65 425,57 411,65 414,48 401,37 418,35"
                      className={styles.startStar}
                    />
                    <text
                      x={node.labelX}
                      y={node.labelY}
                      textAnchor="middle"
                      className={styles.startLabel}
                    >
                      ★ START
                    </text>
                  </g>
                );
              }

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Letter ${node.label}, Morse ${node.code}`}
                  onClick={() => onSelectLetter(node.label)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectLetter(node.label);
                    }
                  }}
                  className={styles.nodeGroup}
                >
                  {node.kind === 'dash' ? (
                    node.orientation === 'vertical' ? (
                      <rect
                        x={node.x - 11}
                        y={node.y - 17}
                        width={22}
                        height={34}
                        rx={11}
                        className={`${styles.nodeShape} ${
                          isOnActivePath ? styles.nodePathActive : ''
                        } ${isTargetNode ? styles.nodeSelected : ''}`}
                      />
                    ) : (
                      <rect
                        x={node.x - 20}
                        y={node.y - 11}
                        width={40}
                        height={22}
                        rx={11}
                        className={`${styles.nodeShape} ${
                          isOnActivePath ? styles.nodePathActive : ''
                        } ${isTargetNode ? styles.nodeSelected : ''}`}
                      />
                    )
                  ) : (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={12}
                      className={`${styles.nodeShape} ${
                        isOnActivePath ? styles.nodePathActive : ''
                      } ${isTargetNode ? styles.nodeSelected : ''}`}
                    />
                  )}
                  <text
                    x={node.labelX}
                    y={node.labelY}
                    textAnchor="middle"
                    className={`${styles.nodeLabel} ${
                      isOnActivePath ? styles.nodeLabelActive : ''
                    }`}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}
