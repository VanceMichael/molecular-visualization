import { Atom, ELEMENT_COLORS } from '../types';

interface AtomTooltipProps {
  atom: Atom;
  position: { x: number; y: number };
  connectedAtomIds: number[];
  atoms: Atom[];
}

export function AtomTooltipComponent({ atom, position, connectedAtomIds, atoms }: AtomTooltipProps) {
  const connectedAtoms = connectedAtomIds.map(id => atoms.find(a => a.id === id)).filter(Boolean) as Atom[];
  const elementColor = ELEMENT_COLORS[atom.element] || '#808080';

  return (
    <div
      style={{
        position: 'fixed',
        left: position.x + 15,
        top: position.y + 15,
        background: 'rgba(30, 30, 50, 0.95)',
        color: 'white',
        padding: '12px 16px',
        borderRadius: '8px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
        fontSize: '14px',
        zIndex: 1000,
        maxWidth: '300px',
        pointerEvents: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', fontWeight: 'bold', fontSize: '16px' }}>
        <div
          style={{
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            backgroundColor: elementColor,
            border: atom.element === 'H' || atom.element === 'C' ? '2px solid #666' : 'none',
          }}
        />
        <span>{atom.element} - {atom.name}</span>
      </div>
      
      <div style={{ marginBottom: '8px', color: '#aaa', fontSize: '13px' }}>
        原子 ID: {atom.id}
      </div>
      
      <div style={{ marginBottom: '8px', color: '#aaa', fontSize: '13px' }}>
        残基: {atom.residueName} (ID: {atom.residueId})
      </div>
      
      <div style={{ marginBottom: '8px', color: '#aaa', fontSize: '13px' }}>
        链: {atom.chainId}
      </div>
      
      <div style={{ marginBottom: '8px' }}>
        <div style={{ color: '#aaa', fontSize: '13px', marginBottom: '4px' }}>坐标:</div>
        <div style={{ fontFamily: 'monospace', fontSize: '13px' }}>
          X: {atom.x.toFixed(3)} Å
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: '13px' }}>
          Y: {atom.y.toFixed(3)} Å
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: '13px' }}>
          Z: {atom.z.toFixed(3)} Å
        </div>
      </div>
      
      <div style={{ marginBottom: '4px' }}>
        <div style={{ color: '#aaa', fontSize: '13px', marginBottom: '4px' }}>温度因子:</div>
        <div style={{ fontFamily: 'monospace', fontSize: '13px' }}>
          {atom.tempFactor.toFixed(2)} Å²
        </div>
      </div>
      
      {connectedAtoms.length > 0 && (
        <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #444' }}>
          <div style={{ color: '#aaa', fontSize: '13px', marginBottom: '6px' }}>
            连接的原子 ({connectedAtoms.length}):
          </div>
          {connectedAtoms.map((conn, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                marginBottom: '3px',
              }}
            >
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: ELEMENT_COLORS[conn.element] || '#808080',
                  border: conn.element === 'H' || conn.element === 'C' ? '1px solid #666' : 'none',
                }}
              />
              <span>{conn.element} (ID: {conn.id})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
