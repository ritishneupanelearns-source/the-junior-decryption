import {
  formatMorseSymbols,
  MORSE_DIGITS,
  MORSE_TREE_NODE_MAP,
  MORSE_TREE_NODES,
  type LetterTraceStep,
  type MorseToken,
} from '../logic/morseCode';
import type { MorseMode } from '../logic/morseChallenges';
import styles from './MorseChartDiagram.module.css';

interface MorseChartDiagramProps {
  mode: MorseMode;
  tokens: readonly MorseToken[];
  activeChar: string | null;
  highlightedNodeIds: readonly string[];
  traceSteps: readonly LetterTraceStep[];
  hideSecretPreview: boolean;
  onSelectLetter: (letter: string) => void;
}

export function MorseChartDiagram({
  mode,
  tokens,
  activeChar,
  highlightedNodeIds,
  traceSteps,
  hideSecretPreview,
  onSelectLetter,
}: MorseChartDiagramProps) {
  const highlightedSet = new Set(highlightedNodeIds);
  const clickableTokens = tokens.filter((t) => !t.isWordGap);

  return (
    <section
      className="squircle-shadow-wrap"
      aria-label="Receive Morse Chart and Live Code Generator Diagram"
    >
      <div className={`squircle-card ${styles.card}`}>
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.title}>Receive Morse Chart &amp; Code Generator</h2>
            <p className={styles.subtitle}>
              Start at the ★ star: step <strong>LEFT</strong> for a{' '}
              <strong>Dash (—)</strong> pill, or step <strong>RIGHT / DOWN</strong> into a{' '}
              <strong>Dot (•)</strong> circle. Tap any letter to hear it!
            </p>
          </div>
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={styles.legendDash} aria-hidden="true" /> Dash (—)
            </span>
            <span className={styles.legendItem}>
              <span className={styles.legendDot} aria-hidden="true" /> Dot (•)
            </span>
          </div>
        </div>

        {/* Receive Morse Branching Tree modeled after documentation chart */}
        <div className={styles.treeScroll}>
          <svg
            viewBox="0 -14 920 352"
            className={styles.treeSvg}
            role="group"
            aria-label="Interactive Receive Morse branching tree"
          >
            <text x="200" y="0" className={styles.branchDirLabel} textAnchor="middle">
              ← DASHES (—) START LEFT
            </text>
            <text x="690" y="0" className={styles.branchDirLabel} textAnchor="middle">
              DOTS (•) START RIGHT →
            </text>

            {/* Connecting orthogonal branches drawn first under nodes */}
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
              const pathD =
                parent.x === node.x || parent.y === node.y
                  ? `M ${parent.x} ${parent.y} L ${node.x} ${node.y}`
                  : `M ${parent.x} ${parent.y} L ${parent.x} ${node.y} L ${node.x} ${node.y}`;
              return (
                <path
                  key={`edge-${parent.id}-${node.id}`}
                  d={pathD}
                  fill="none"
                  className={edgeLit ? styles.edgeActive : styles.edge}
                />
              );
            })}

            {/* Clickable Nodes */}
            {MORSE_TREE_NODES.map((node) => {
              const isLit = highlightedSet.has(node.id);
              const isSelected = activeChar === node.id;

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
                        className={`${styles.nodeShape} ${isLit ? styles.nodeLit : ''} ${
                          isSelected ? styles.nodeSelected : ''
                        }`}
                      />
                    ) : (
                      <rect
                        x={node.x - 20}
                        y={node.y - 11}
                        width={40}
                        height={22}
                        rx={11}
                        className={`${styles.nodeShape} ${isLit ? styles.nodeLit : ''} ${
                          isSelected ? styles.nodeSelected : ''
                        }`}
                      />
                    )
                  ) : (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={12}
                      className={`${styles.nodeShape} ${isLit ? styles.nodeLit : ''} ${
                        isSelected ? styles.nodeSelected : ''
                      }`}
                    />
                  )}
                  <text
                    x={node.labelX}
                    y={node.labelY}
                    textAnchor="middle"
                    className={`${styles.nodeLabel} ${isLit ? styles.nodeLabelLit : ''}`}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Numbers 1-0 compact quick strip */}
        <div className={styles.digitsRow} aria-label="Morse code numbers reference">
          <span className={styles.digitsTitle}>Numbers:</span>
          {MORSE_DIGITS.map((item) => (
            <button
              key={item.char}
              type="button"
              onClick={() => onSelectLetter(item.char)}
              className={`${styles.digitChip} ${
                activeChar === item.char ? styles.digitChipActive : ''
              }`}
            >
              <strong>{item.char}</strong> <span>{formatMorseSymbols(item.code)}</span>
            </button>
          ))}
        </div>

        {/* Bottom Live Code Generator Diagram */}
        <div
          className={styles.generatorDiagram}
          aria-label="Live Morse Code Generator Diagram"
        >
          <div className={styles.genHeader}>
            <h3 className={styles.genTitle}>Live Code Generator Diagram</h3>
            {!hideSecretPreview && clickableTokens.length > 0 ? (
              <div className={styles.genLetterTabs}>
                {clickableTokens.slice(0, 12).map((tok) => (
                  <button
                    key={`${tok.index}-${tok.char}`}
                    type="button"
                    onClick={() => onSelectLetter(tok.char)}
                    className={`${styles.genTab} ${
                      activeChar === tok.char ? styles.genTabActive : ''
                    }`}
                  >
                    {tok.char}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {hideSecretPreview && mode === 'decode' ? (
            <p className={styles.genHint}>
              Secret Mode: Trace each incoming • and — from ★ above to uncover the hidden
              letter, then type your answer above to reveal the generator path!
            </p>
          ) : traceSteps.length === 0 || !activeChar ? (
            <p className={styles.genHint}>
              Type any letter or tap a node on the tree to watch how Morse builds its code
              step-by-step from ★!
            </p>
          ) : (
            <div className={styles.flowTrack} aria-live="polite">
              <div className={styles.flowStep}>
                <span className={styles.flowBubbleStart}>★</span>
                <span className={styles.flowCaption}>Start</span>
              </div>

              {traceSteps.map((step, idx) => (
                <div key={`${step.partialCode}-${idx}`} className={styles.flowSegment}>
                  <span className={styles.flowArrow} aria-hidden="true">
                    →
                  </span>
                  <div className={styles.flowStep}>
                    <span
                      className={`${styles.flowBubble} ${
                        step.signal === '-' ? styles.flowDash : styles.flowDot
                      }`}
                    >
                      {step.signal === '-' ? '—' : '•'} {step.nodeChar}
                    </span>
                    <span className={styles.flowCaption}>
                      {step.signalLabel} ({step.nodeChar})
                    </span>
                  </div>
                </div>
              ))}

              <span className={styles.flowArrow} aria-hidden="true">
                =
              </span>
              <div className={styles.flowResult}>
                <span className={styles.flowResultChar}>{activeChar}</span>
                <span className={styles.flowResultCode}>
                  {formatMorseSymbols(
                    traceSteps[traceSteps.length - 1]?.partialCode ?? '',
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
