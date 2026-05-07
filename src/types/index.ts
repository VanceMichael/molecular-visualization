export interface Atom {
  id: number;
  element: string;
  name: string;
  x: number;
  y: number;
  z: number;
  residueName: string;
  residueId: number;
  chainId: string;
  tempFactor: number;
}

export interface Bond {
  atom1: number;
  atom2: number;
  type: 'single' | 'double' | 'triple' | 'aromatic';
}

export interface MoleculeData {
  atoms: Atom[];
  bonds: Bond[];
}

export type DisplayMode = 'ballStick' | 'spaceFilling' | 'backbone';

export interface AtomTooltip {
  atom: Atom;
  position: { x: number; y: number };
}

export const ELEMENT_COLORS: Record<string, string> = {
  H: '#FFFFFF',
  C: '#333333',
  N: '#0000FF',
  O: '#FF0000',
  F: '#00FF00',
  Cl: '#00FF00',
  Br: '#FF4500',
  I: '#9932CC',
  P: '#FF8C00',
  S: '#FFFF00',
  B: '#FFA500',
  Fe: '#A52A2A',
  Ca: '#808080',
  Na: '#0000CD',
  Mg: '#228B22',
  Zn: '#7D7D7D',
  Cu: '#0000CD',
  Mn: '#9ACD32',
  Al: '#B22222',
  Ag: '#D3D3D3',
  Cd: '#B22222',
  Co: '#FF4500',
  Cr: '#FF0000',
  Ni: '#808080',
  Se: '#FFA500',
  Si: '#808080',
  V: '#A020F0',
  W: '#333333',
  Au: '#FFD700',
};

export const ELEMENT_RADII: Record<string, number> = {
  H: 0.37,
  C: 0.77,
  N: 0.75,
  O: 0.73,
  F: 0.71,
  Cl: 0.99,
  Br: 1.14,
  I: 1.33,
  P: 1.06,
  S: 1.02,
  B: 0.88,
  Fe: 1.26,
  Ca: 1.74,
  Na: 1.54,
  Mg: 1.30,
  Zn: 1.53,
  Cu: 1.28,
  Mn: 1.32,
  Al: 1.43,
  Ag: 1.44,
  Cd: 1.49,
  Co: 1.25,
  Cr: 1.29,
  Ni: 1.24,
  Se: 1.17,
  Si: 1.17,
  V: 1.34,
  W: 1.37,
  Au: 1.44,
};
