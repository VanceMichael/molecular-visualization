import { useState, useMemo, useCallback } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Center } from '@react-three/drei';
import { MoleculeComponent } from './MoleculeComponent';
import { AtomTooltipComponent } from './AtomTooltip';
import { MoleculeData, DisplayMode, Atom } from '../types';

interface MoleculeViewerProps {
  moleculeData: MoleculeData;
  displayMode: DisplayMode;
}

function Scene({ moleculeData, displayMode, onAtomHover }: {
  moleculeData: MoleculeData;
  displayMode: DisplayMode;
  onAtomHover: (atom: Atom | null, event: ThreeEvent<PointerEvent>) => void;
}) {
  return (
    <>
      <color attach="background" args={['#1a1a2e']} />
      <fog attach="fog" args={['#1a1a2e', 30, 100]} />
      
      <ambientLight intensity={0.6} />
      
      <directionalLight position={[15, 15, 10]} intensity={1.2} color="#ffffff" />
      <directionalLight position={[-15, -10, -15]} intensity={0.7} color="#e6e6ff" />
      <directionalLight position={[0, -15, 15]} intensity={0.5} color="#ffe6e6" />
      
      <pointLight position={[0, 0, 20]} intensity={0.8} color="#ffffff" />
      <pointLight position={[0, 0, -20]} intensity={0.4} color="#aaaaff" />
      <pointLight position={[20, 0, 0]} intensity={0.4} color="#ffaaaa" />
      
      <hemisphereLight intensity={0.3} groundColor="#1a1a3e" />
      
      <Center>
        <MoleculeComponent
          moleculeData={moleculeData}
          displayMode={displayMode}
          onAtomHover={onAtomHover}
        />
      </Center>
      
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        minDistance={5}
        maxDistance={50}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        screenSpacePanning={false}
      />
    </>
  );
}

export function MoleculeViewer({ moleculeData, displayMode }: MoleculeViewerProps) {
  const [hoveredAtom, setHoveredAtom] = useState<Atom | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number } | null>(null);
  const [atomBonds, setAtomBonds] = useState<number[]>([]);
  const [hasError, setHasError] = useState(false);

  const atomBondMap = useMemo(() => {
    const map = new Map<number, number[]>();
    moleculeData.bonds.forEach(bond => {
      if (!map.has(bond.atom1)) map.set(bond.atom1, []);
      if (!map.has(bond.atom2)) map.set(bond.atom2, []);
      map.get(bond.atom1)!.push(bond.atom2);
      map.get(bond.atom2)!.push(bond.atom1);
    });
    return map;
  }, [moleculeData.bonds]);

  const handleAtomHover = useCallback((atom: Atom | null, event: ThreeEvent<PointerEvent>) => {
    if (atom) {
      setHoveredAtom(atom);
      setTooltipPosition({ x: event.clientX, y: event.clientY });
      setAtomBonds(atomBondMap.get(atom.id) || []);
    } else {
      setHoveredAtom(null);
      setTooltipPosition(null);
      setAtomBonds([]);
    }
  }, [atomBondMap]);

  if (hasError) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        width: '100%', 
        height: '100%',
        background: '#1a1a2e',
        color: '#ff6666',
        fontSize: '16px'
      }}>
        渲染出错，请刷新页面重试
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [0, 0, 15], fov: 60 }}
        style={{ background: '#1a1a2e' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#1a1a2e');
        }}
        onError={() => setHasError(true)}
      >
        <Scene
          moleculeData={moleculeData}
          displayMode={displayMode}
          onAtomHover={handleAtomHover}
        />
      </Canvas>
      
      {hoveredAtom && tooltipPosition && (
        <AtomTooltipComponent
          atom={hoveredAtom}
          position={tooltipPosition}
          connectedAtomIds={atomBonds}
          atoms={moleculeData.atoms}
        />
      )}
    </div>
  );
}
