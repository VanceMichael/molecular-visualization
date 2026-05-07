import { useMemo } from 'react';
import * as THREE from 'three';
import { Bond, Atom, DisplayMode, ELEMENT_COLORS } from '../types';

interface BondComponentProps {
  bond: Bond;
  atom1: Atom;
  atom2: Atom;
  displayMode: DisplayMode;
  scale?: number;
}

export function BondComponent({ bond, atom1, atom2, displayMode, scale = 1 }: BondComponentProps) {
  const bondInfo = useMemo(() => {
    const p1 = new THREE.Vector3(atom1.x * 0.3, atom1.y * 0.3, atom1.z * 0.3);
    const p2 = new THREE.Vector3(atom2.x * 0.3, atom2.y * 0.3, atom2.z * 0.3);
    const direction = new THREE.Vector3().subVectors(p2, p1);
    const length = direction.length();
    const orientation = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize()
    );

    return { p1, p2, length, orientation, direction };
  }, [atom1, atom2]);

  if (displayMode === 'spaceFilling') {
    return null;
  }

  const bondRadius = displayMode === 'backbone' ? 0.03 * scale : 0.05 * scale;
  const color1 = ELEMENT_COLORS[atom1.element] || '#808080';
  const color2 = ELEMENT_COLORS[atom2.element] || '#808080';

  const halfLength = bondInfo.length / 2;
  const gap = 0.02 * scale;
  const actualHalfLength = Math.max(halfLength - gap / 2, 0.01);

  const atom1HalfPos = bondInfo.p1.clone().add(
    new THREE.Vector3(0, actualHalfLength / 2, 0).applyQuaternion(bondInfo.orientation)
  );
  const atom2HalfPos = bondInfo.p2.clone().add(
    new THREE.Vector3(0, -actualHalfLength / 2, 0).applyQuaternion(bondInfo.orientation)
  );

  const renderSingleBond = () => {
    return (
      <group>
        <mesh
          position={atom1HalfPos}
          quaternion={bondInfo.orientation}
        >
          <cylinderGeometry args={[bondRadius, bondRadius, actualHalfLength, 8]} />
          <meshStandardMaterial color={color1} metalness={0.1} roughness={0.5} />
        </mesh>
        <mesh
          position={atom2HalfPos}
          quaternion={bondInfo.orientation}
        >
          <cylinderGeometry args={[bondRadius, bondRadius, actualHalfLength, 8]} />
          <meshStandardMaterial color={color2} metalness={0.1} roughness={0.5} />
        </mesh>
      </group>
    );
  };

  const renderDoubleBond = () => {
    const offset = 0.08 * scale;

    const createParallelCylinders = (color: string, basePosition: THREE.Vector3, invert: boolean = false) => {
      return [-1, 1].map((sign) => {
        const localOffset = new THREE.Vector3(sign * offset, 0, 0).applyQuaternion(bondInfo.orientation);
        const position = basePosition.clone().add(localOffset);
        
        return (
          <mesh
            key={`${sign}-${invert ? '2' : '1'}`}
            position={position}
            quaternion={bondInfo.orientation}
          >
            <cylinderGeometry args={[bondRadius * 0.7, bondRadius * 0.7, actualHalfLength, 6]} />
            <meshStandardMaterial color={color} metalness={0.1} roughness={0.5} />
          </mesh>
        );
      });
    };

    return (
      <group>
        {createParallelCylinders(color1, atom1HalfPos)}
        {createParallelCylinders(color2, atom2HalfPos, true)}
      </group>
    );
  };

  const renderTripleBond = () => {
    const offset = 0.1 * scale;

    const createParallelCylinders = (color: string, basePosition: THREE.Vector3) => {
      return [-1, 0, 1].map((sign) => {
        const localOffset = new THREE.Vector3(sign * offset, 0, 0).applyQuaternion(bondInfo.orientation);
        const position = basePosition.clone().add(localOffset);
        
        return (
          <mesh
            key={`${sign}-${color}`}
            position={position}
            quaternion={bondInfo.orientation}
          >
            <cylinderGeometry args={[bondRadius * 0.6, bondRadius * 0.6, actualHalfLength, 6]} />
            <meshStandardMaterial color={color} metalness={0.1} roughness={0.5} />
          </mesh>
        );
      });
    };

    return (
      <group>
        {createParallelCylinders(color1, atom1HalfPos)}
        {createParallelCylinders(color2, atom2HalfPos)}
      </group>
    );
  };

  switch (bond.type) {
    case 'double':
      return renderDoubleBond();
    case 'triple':
      return renderTripleBond();
    case 'single':
    case 'aromatic':
    default:
      return renderSingleBond();
  }
}
