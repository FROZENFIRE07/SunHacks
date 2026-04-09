import { useCallback, useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ForceGraph2D from 'react-force-graph-2d';
import { useStore } from '../store';
import { MOCK_GRAPH_DATA } from '../mockData';
import type { GraphNode } from '../types';
import Navbar from './Navbar';

const NODE_COLORS: Record<string, string> = {
  decision: '#4d8eff',
  person:   '#4ade80',
  system:   '#ffb786',
  source:   '#c084fc',
};

const NODE_LABELS: Record<string, string> = {
  decision: 'Decision',
  person:   'Person',
  system:   'System',
  source:   'Source',
};

export default function GraphView() {
  const navigateTo = useStore(s => s.navigateTo);
  const selectedGraphNode = useStore(s => s.selectedGraphNode);
  const graphPanelOpen = useStore(s => s.graphPanelOpen);
  const selectGraphNode = useStore(s => s.selectGraphNode);
  const closeGraphPanel = useStore(s => s.closeGraphPanel);

  const fgRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [graphData] = useState(() => {
    // Clone data for force-graph (it mutates the objects)
    return {
      nodes: MOCK_GRAPH_DATA.nodes.map(n => ({ ...n })),
      links: MOCK_GRAPH_DATA.links.map(l => ({ ...l })),
    };
  });

  // Resize observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Zoom to fit on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      fgRef.current?.zoomToFit(600, 80);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const paintNode = useCallback((node: any, ctx: CanvasRenderingContext2D) => {
    const x = node.x as number;
    const y = node.y as number;
    const color = NODE_COLORS[node.type] || '#adc6ff';
    const isHovered = hoveredNode === node.id;
    const isSelected = selectedGraphNode?.id === node.id;
    const baseRadius = node.type === 'decision' ? 10 : 7;
    const radius = (isHovered || isSelected) ? baseRadius + 3 : baseRadius;

    // Glow effect
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = isHovered || isSelected ? 25 : 12;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();

    // Inner bright core
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.5, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fill();

    // Label
    if (isHovered || isSelected || node.type === 'decision') {
      ctx.font = `${isHovered ? 'bold ' : ''}9px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isHovered || isSelected ? '#ffffff' : 'rgba(229,225,228,0.7)';
      ctx.fillText(node.label, x, y + radius + 4);
    }
  }, [hoveredNode, selectedGraphNode]);

  const paintLink = useCallback((link: any, ctx: CanvasRenderingContext2D) => {
    const src = link.source;
    const tgt = link.target;
    if (!src || !tgt || !src.x || !tgt.x) return;

    ctx.beginPath();
    ctx.moveTo(src.x, src.y);
    ctx.lineTo(tgt.x, tgt.y);
    ctx.strokeStyle = 'rgba(140,144,159,0.15)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }, []);

  const handleNodeClick = useCallback((node: any, event: MouseEvent) => {
    event.stopPropagation();
    selectGraphNode(node as GraphNode);
    // Center on node
    fgRef.current?.centerAt(node.x, node.y, 400);
  }, [selectGraphNode]);

  const handleBackgroundClick = useCallback(() => {
    closeGraphPanel();
  }, [closeGraphPanel]);

  // Get connections for selected node
  const getConnections = (nodeId: string) => {
    return MOCK_GRAPH_DATA.links
      .filter(l => l.source === nodeId || l.target === nodeId)
      .map(l => {
        const otherId = l.source === nodeId ? l.target : l.source;
        const otherNode = MOCK_GRAPH_DATA.nodes.find(n => n.id === otherId);
        return { node: otherNode, label: l.label };
      })
      .filter(c => c.node);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--surface)' }}>
      <Navbar />

      {/* Sub-navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 24px', background: 'var(--surface-container-low)', borderBottom: '1px solid rgba(66,71,84,0.1)' }}>
        <motion.button
          onClick={() => navigateTo('dashboard')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ background: 'none', border: 'none', color: 'var(--outline)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8125rem' }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_back</span>
          Intelligence
        </motion.button>

        <div style={{ height: 16, width: 1, background: 'var(--outline-variant)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="material-symbols-outlined filled" style={{ fontSize: 18, color: 'var(--primary)' }}>hub</span>
          <span className="font-headline" style={{ fontWeight: 700, fontSize: '1rem' }}>Knowledge Graph</span>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
          {Object.entries(NODE_COLORS).map(([type, color]) => (
            <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: `0 0 8px ${color}` }} />
              <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {NODE_LABELS[type]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Graph Canvas + Side Panel */}
      <div style={{ flex: 1, display: 'flex', position: 'relative', overflow: 'hidden' }}>
        {/* Graph Canvas */}
        <div ref={containerRef} style={{ flex: 1, position: 'relative' }}>
          <ForceGraph2D
            ref={fgRef}
            graphData={graphData}
            width={dimensions.width}
            height={dimensions.height}
            backgroundColor="#131315"
            nodeCanvasObject={paintNode}
            linkCanvasObject={paintLink}
            onNodeClick={handleNodeClick}
            onBackgroundClick={handleBackgroundClick}
            onNodeHover={(node: any) => setHoveredNode(node?.id || null)}
            nodePointerAreaPaint={(node: any, color: string, ctx: CanvasRenderingContext2D) => {
              ctx.beginPath();
              ctx.arc(node.x, node.y, 14, 0, 2 * Math.PI);
              ctx.fillStyle = color;
              ctx.fill();
            }}
            cooldownTicks={80}
            d3AlphaDecay={0.02}
            d3VelocityDecay={0.3}
            linkDirectionalParticles={1}
            linkDirectionalParticleWidth={2}
            linkDirectionalParticleColor={() => 'rgba(173,198,255,0.3)'}
          />

          {/* Stats Overlay */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            style={{
              position: 'absolute', bottom: 24, left: 24,
              display: 'flex', gap: 16, padding: '12px 20px', borderRadius: 'var(--radius-xl)',
            }}
            className="glass-panel"
          >
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }} className="font-headline">{MOCK_GRAPH_DATA.nodes.length}</div>
              <div style={{ fontSize: '0.5625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Nodes</div>
            </div>
            <div style={{ width: 1, background: 'var(--outline-variant)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }} className="font-headline">{MOCK_GRAPH_DATA.links.length}</div>
              <div style={{ fontSize: '0.5625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Relations</div>
            </div>
            <div style={{ width: 1, background: 'var(--outline-variant)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#4ade80' }} className="font-headline">{MOCK_GRAPH_DATA.nodes.filter(n => n.type === 'decision').length}</div>
              <div style={{ fontSize: '0.5625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Decisions</div>
            </div>
          </motion.div>
        </div>

        {/* Side Panel */}
        <AnimatePresence>
          {graphPanelOpen && selectedGraphNode && (
            <motion.aside
              initial={{ x: 380, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 380, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              style={{
                width: 380, background: 'var(--surface-container-low)', padding: 28,
                overflowY: 'auto', borderLeft: '1px solid rgba(66,71,84,0.1)',
                display: 'flex', flexDirection: 'column', gap: 24,
              }}
            >
              {/* Close button */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  Node Inspector
                </span>
                <motion.button
                  onClick={closeGraphPanel}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  style={{ width: 28, height: 28, borderRadius: 'var(--radius-md)', background: 'var(--surface-container-high)', border: 'none', color: 'var(--on-surface-variant)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                </motion.button>
              </div>

              {/* Node Info */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%',
                    background: NODE_COLORS[selectedGraphNode.type],
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: `0 0 20px ${NODE_COLORS[selectedGraphNode.type]}40`,
                  }}>
                    <span className="material-symbols-outlined filled" style={{ fontSize: 22, color: '#131315' }}>
                      {selectedGraphNode.type === 'decision' ? 'gavel' : selectedGraphNode.type === 'person' ? 'person' : selectedGraphNode.type === 'system' ? 'memory' : 'chat'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-headline" style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 2 }}>{selectedGraphNode.label}</h3>
                    <span style={{
                      fontSize: '0.5625rem', padding: '2px 8px', borderRadius: 'var(--radius-sm)',
                      background: `${NODE_COLORS[selectedGraphNode.type]}20`,
                      color: NODE_COLORS[selectedGraphNode.type],
                      textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600,
                    }}>
                      {NODE_LABELS[selectedGraphNode.type]}
                    </span>
                  </div>
                </div>

                {selectedGraphNode.description && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)', lineHeight: 1.7 }}>
                    {selectedGraphNode.description}
                  </p>
                )}
              </div>

              {/* Connections */}
              <div>
                <h4 style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: 12 }}>
                  Connected Entities
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {getConnections(selectedGraphNode.id).map((conn, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.25 }}
                      whileHover={{ x: 4 }}
                      onClick={() => conn.node && selectGraphNode(conn.node as GraphNode)}
                      style={{
                        padding: 12, background: 'var(--surface-container-high)',
                        borderRadius: 'var(--radius-md)', cursor: 'pointer',
                        borderLeft: `3px solid ${NODE_COLORS[conn.node?.type || 'decision']}40`,
                        transition: 'background 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{
                            width: 8, height: 8, borderRadius: '50%',
                            background: NODE_COLORS[conn.node?.type || 'decision'],
                            boxShadow: `0 0 6px ${NODE_COLORS[conn.node?.type || 'decision']}`,
                          }} />
                          <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{conn.node?.label}</span>
                        </div>
                        <span style={{ fontSize: '0.5625rem', color: 'var(--outline)', textTransform: 'uppercase' }}>
                          {NODE_LABELS[conn.node?.type || 'decision']}
                        </span>
                      </div>
                      {conn.label && (
                        <div style={{ marginTop: 4, fontSize: '0.6875rem', color: 'var(--on-surface-variant)', marginLeft: 16, fontStyle: 'italic' }}>
                          {conn.label}
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              {selectedGraphNode.type === 'decision' && (
                <motion.button
                  onClick={() => navigateTo('detail', selectedGraphNode.id)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    width: '100%', padding: 12, borderRadius: 'var(--radius-md)',
                    border: 'none', cursor: 'pointer', fontFamily: 'Manrope, sans-serif',
                    fontWeight: 700, fontSize: '0.875rem', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', gap: 8,
                    background: 'linear-gradient(135deg, #adc6ff, #4d8eff)',
                    color: 'var(--on-primary-container)',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>open_in_new</span>
                  View Full Decision Dossier
                </motion.button>
              )}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
