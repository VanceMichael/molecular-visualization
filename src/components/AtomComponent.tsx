import { ThreeEvent } from '@react-three/fiber';
import { Atom, DisplayMode, ELEMENT_COLORS, ELEMENT_RADII } from '../types';

interface AtomComponentProps {
  atom: Atom;
  displayMode: DisplayMode;
  onHover: (atom: Atom | null, event: ThreeEvent<PointerEvent>) => void;
  scale?: number;
}

export function AtomComponent({ atom, displayMode, onHover, scale = 1 }: AtomComponentProps) {
  const color = ELEMENT_COLORS[atom.element] || '#808080';
  
  let radius: number;
  switch (displayMode) {
    case 'spaceFilling':
      radius = (ELEMENT_RADII[atom.element] || 1.0) * 0.3 * scale;
      break;
    case 'backbone':
      radius = 0.1 * scale;
      break;
    case 'ballStick':
    default:
      radius = 0.2 * scale;
      break;
  }

  return (
    <mesh
      position={[atom.x * 0.3, atom.y * 0.3, atom.z * 0.3]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(atom, e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHover(null, e);
      }}
    >
      <sphereGeometry args={[radius, 16, 16]} />
      <meshStandardMaterial
        color={color}
        metalness={0.1}
        roughness={0.5}
      />
    </mesh>
  );
}
