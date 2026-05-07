import { useMemo } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { AtomComponent } from './AtomComponent';
import { BondComponent } from './BondComponent';
import { MoleculeData, DisplayMode, Atom } from '../types';

interface MoleculeComponentProps {
  moleculeData: MoleculeData;
  displayMode: DisplayMode;
  onAtomHover: (atom: Atom | null, event: ThreeEvent<PointerEvent>) => void;
  scale?: number;
}

export function MoleculeComponent({ moleculeData, displayMode, onAtomHover, scale = 1 }: MoleculeComponentProps) {
  const atomMap = useMemo(() => {
    const map = new Map<number, Atom>();
    moleculeData.atoms.forEach(atom => map.set(atom.id, atom));
    return map;
  }, [moleculeData.atoms]);

  const center = useMemo(() => {
    if (moleculeData.atoms.length === 0) return { x: 0, y: 0, z: 0 };
    const sum = moleculeData.atoms.reduce(
      (acc, atom) => ({
        x: acc.x + atom.x,
        y: acc.y + atom.y,
        z: acc.z + atom.z,
      }),
      { x: 0, y: 0, z: 0 }
    );
    const count = moleculeData.atoms.length;
    return { x: sum.x / count, y: sum.y / count, z: sum.z / count };
  }, [moleculeData.atoms]);

  return (
    <group position={[-center.x * 0.3, -center.y * 0.3, -center.z * 0.3]}>
      {moleculeData.atoms.map(atom => (
        <AtomComponent
          key={`atom-${atom.id}`}
          atom={atom}
          displayMode={displayMode}
          onHover={onAtomHover}
          scale={scale}
        />
      ))}
      {moleculeData.bonds.map((bond, index) => {
        const atom1 = atomMap.get(bond.atom1);
        const atom2 = atomMap.get(bond.atom2);
        if (!atom1 || !atom2) return null;
        return (
          <BondComponent
            key={`bond-${index}`}
            bond={bond}
            atom1={atom1}
            atom2={atom2}
            displayMode={displayMode}
            scale={scale}
          />
        );
      })}
    </group>
  );
}
