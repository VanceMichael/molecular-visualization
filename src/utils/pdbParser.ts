import { Atom, Bond, MoleculeData } from '../types';

const ELEMENT_SYMBOLS = [
  'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
  'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
  'Fe', 'Zn', 'Cu', 'Mn', 'Ag', 'Cd', 'Co', 'Cr', 'Ni', 'Se',
  'V', 'W', 'Au', 'Br', 'I'
];

function extractElement(name: string): string {
  const trimmed = name.trim();
  for (const symbol of ELEMENT_SYMBOLS) {
    if (trimmed.toLowerCase().startsWith(symbol.toLowerCase())) {
      return symbol.toUpperCase();
    }
  }
  return 'C';
}

function parseAtomLine(line: string): Atom | null {
  if (!line.startsWith('ATOM') && !line.startsWith('HETATM')) return null;

  try {
    const id = parseInt(line.substring(6, 11).trim(), 10);
    const name = line.substring(12, 16).trim();
    const residueName = line.substring(17, 20).trim();
    const chainId = line.substring(21, 22).trim() || 'A';
    const residueId = parseInt(line.substring(22, 26).trim(), 10);
    const x = parseFloat(line.substring(30, 38).trim());
    const y = parseFloat(line.substring(38, 46).trim());
    const z = parseFloat(line.substring(46, 54).trim());
    const tempFactor = parseFloat(line.substring(60, 66).trim()) || 0;
    const element = line.substring(76, 78).trim() || extractElement(name);

    return {
      id,
      element: element.toUpperCase(),
      name,
      x,
      y,
      z,
      residueName,
      residueId,
      chainId,
      tempFactor,
    };
  } catch {
    return null;
  }
}

function parseConnectLine(line: string, bondOccurrences: Map<string, number>): void {
  if (!line.startsWith('CONECT')) return;

  try {
    const atom1 = parseInt(line.substring(6, 11).trim(), 10);
    const atom2 = parseInt(line.substring(11, 16).trim(), 10);
    const atom3 = line.length > 16 ? parseInt(line.substring(16, 21).trim(), 10) : NaN;
    const atom4 = line.length > 21 ? parseInt(line.substring(21, 26).trim(), 10) : NaN;

    const bondAtoms = [atom2];
    if (!isNaN(atom3)) bondAtoms.push(atom3);
    if (!isNaN(atom4)) bondAtoms.push(atom4);

    for (const atom of bondAtoms) {
      if (isNaN(atom) || isNaN(atom1)) continue;
      const key = [Math.min(atom1, atom), Math.max(atom1, atom)].join('-');
      const currentCount = bondOccurrences.get(key) || 0;
      bondOccurrences.set(key, currentCount + 1);
    }
  } catch {
    // Skip invalid lines
  }
}

function calculateDistance(atom1: Atom, atom2: Atom): number {
  const dx = atom1.x - atom2.x;
  const dy = atom1.y - atom2.y;
  const dz = atom1.z - atom2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function getBondTypeFromOccurrences(occurrences: number): Bond['type'] {
  switch (occurrences) {
    case 3:
      return 'triple';
    case 2:
      return 'double';
    case 1:
    default:
      return 'single';
  }
}

function inferBondsFromDistance(atoms: Atom[]): Map<string, { atom1: number; atom2: number; occurrences: number }> {
  const bondInfo = new Map<string, { atom1: number; atom2: number; occurrences: number }>();
  const covalentRadii: Record<string, number> = {
    H: 0.31, C: 0.76, N: 0.71, O: 0.66, F: 0.57,
    P: 1.07, S: 1.05, Cl: 1.02, Br: 1.20, I: 1.39,
    Fe: 1.32, Zn: 1.22, Cu: 1.32, Mn: 1.39,
    Ag: 1.45, Cd: 1.44, Co: 1.26, Cr: 1.22,
    Ni: 1.24, Se: 1.16, Si: 1.11, V: 1.34,
    W: 1.37, Au: 1.36, B: 0.84, Ca: 1.74,
    Na: 1.54, Mg: 1.30, Al: 1.43,
  };

  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const atom1 = atoms[i];
      const atom2 = atoms[j];
      const distance = calculateDistance(atom1, atom2);

      const radius1 = covalentRadii[atom1.element] || 0.77;
      const radius2 = covalentRadii[atom2.element] || 0.77;
      const maxBondLength = radius1 + radius2 + 0.4;

      if (distance <= maxBondLength && distance > 0.1) {
        const key = [Math.min(atom1.id, atom2.id), Math.max(atom1.id, atom2.id)].join('-');
        if (!bondInfo.has(key)) {
          bondInfo.set(key, {
            atom1: atom1.id,
            atom2: atom2.id,
            occurrences: 1,
          });
        }
      }
    }
  }

  return bondInfo;
}

function refineBondTypesByValence(
  bonds: { atom1: number; atom2: number; type: Bond['type'] }[],
  atoms: Atom[]
): void {
  const atomBondOrder = new Map<number, number>();
  const atomBonds = new Map<number, number[]>();

  for (const bond of bonds) {
    const order = bond.type === 'triple' ? 3 : bond.type === 'double' ? 2 : 1;
    atomBondOrder.set(bond.atom1, (atomBondOrder.get(bond.atom1) || 0) + order);
    atomBondOrder.set(bond.atom2, (atomBondOrder.get(bond.atom2) || 0) + order);

    if (!atomBonds.has(bond.atom1)) atomBonds.set(bond.atom1, []);
    if (!atomBonds.has(bond.atom2)) atomBonds.set(bond.atom2, []);
    atomBonds.get(bond.atom1)!.push(bond.atom2);
    atomBonds.get(bond.atom2)!.push(bond.atom1);
  }

  const expectedTotalOrder: Record<string, number> = {
    H: 1, C: 4, N: 3, O: 2, S: 2, P: 5, F: 1, Cl: 1, Br: 1, I: 1,
    B: 3, Si: 4,
  };

  const atomsById = new Map(atoms.map(a => [a.id, a]));
  const bondsMap = new Map(bonds.map((b, i) => ([`${Math.min(b.atom1, b.atom2)}-${Math.max(b.atom1, b.atom2)}`, { bond: b, index: i }])));

  for (const [atomId, currentOrder] of atomBondOrder) {
    const atom = atomsById.get(atomId);
    if (!atom) continue;

    const expected = expectedTotalOrder[atom.element];
    if (!expected) continue;

    const deficit = expected - currentOrder;
    if (deficit <= 0) continue;

    const connectedAtoms = atomBonds.get(atomId) || [];
    
    for (const connectedId of connectedAtoms) {
      if (deficit <= 0) break;
      
      const key = `${Math.min(atomId, connectedId)}-${Math.max(atomId, connectedId)}`;
      const bondData = bondsMap.get(key);
      if (!bondData) continue;

      const bond = bondData.bond;
      
      if (bond.type === 'single' && deficit >= 1) {
        bond.type = 'double';
        atomBondOrder.set(atomId, (atomBondOrder.get(atomId) || 0) + 1);
        atomBondOrder.set(connectedId, (atomBondOrder.get(connectedId) || 0) + 1);
        continue;
      }
      
      if (bond.type === 'double' && deficit >= 1) {
        bond.type = 'triple';
        atomBondOrder.set(atomId, (atomBondOrder.get(atomId) || 0) + 1);
        atomBondOrder.set(connectedId, (atomBondOrder.get(connectedId) || 0) + 1);
        continue;
      }
    }
  }
}

export function parsePDB(content: string): MoleculeData {
  const lines = content.split('\n');
  const atoms: Atom[] = [];
  const bondOccurrences = new Map<string, number>();
  let hasConnectRecords = false;

  for (const line of lines) {
    if (line.startsWith('ATOM') || line.startsWith('HETATM')) {
      const atom = parseAtomLine(line);
      if (atom) {
        atoms.push(atom);
      }
    } else if (line.startsWith('CONECT')) {
      hasConnectRecords = true;
      parseConnectLine(line, bondOccurrences);
    }
  }

  let bonds: { atom1: number; atom2: number; type: Bond['type'] }[];

  if (hasConnectRecords && bondOccurrences.size > 0) {
    bonds = Array.from(bondOccurrences.entries()).map(([key, occurrences]) => {
      const [atom1Str, atom2Str] = key.split('-');
      const atom1 = parseInt(atom1Str, 10);
      const atom2 = parseInt(atom2Str, 10);
      return {
        atom1,
        atom2,
        type: getBondTypeFromOccurrences(occurrences),
      };
    });
  } else {
    const inferredBondInfo = inferBondsFromDistance(atoms);
    bonds = Array.from(inferredBondInfo.values()).map(info => ({
      atom1: info.atom1,
      atom2: info.atom2,
      type: 'single',
    }));

    refineBondTypesByValence(bonds, atoms);
  }

  return {
    atoms,
    bonds,
  };
}

export const samplePDB = `HEADER    HYDROLASE                               22-JAN-98   1CRN              
TITLE     CRAMBIN                                                             
COMPND    MOL_ID: 1;                                                            
COMPND   2 MOLECULE: CRAMBIN;                                                   
COMPND   3 CHAIN: A;                                                             
COMPND   4 ENGINEERED: NO;                                                       
COMPND   5 MUTATION: NO;                                                         
SOURCE    MOL_ID: 1;                                                              
SOURCE   2 ORGANISM_SCIENTIFIC: CRAMBE HISPANICA;                                
SOURCE   3 ORGANISM_COMMON: ABYSSINIAN CABBAGE;                                  
SOURCE   4 ORGANISM_TAXID: 3714;                                                 
SOURCE   5 CELL: SEED;                                                            
EXPDTA    X-RAY DIFFRACTION                                                       
AUTHOR    G.J.HOLLOWAY,T.L.BLUNDELL,G.DODSON,J.P.WILLIAMS,                     
AUTHOR   2 S.M.McMAHON,G.G.DODSON                                                
REVDAT   3   15-MAR-11 1CRN    1       SEQADV                                   
REVDAT   2   07-FEB-06 1CRN    1       JRNL                                     
REVDAT   1   09-DEC-99 1CRN    0                                                  
JRNL        AUTH   G.J.HOLLOWAY,T.L.BLUNDELL,G.G.DODSON,                        
JRNL        AUTH 2 J.P.WILLIAMS,S.M.McMAHON                                      
JRNL        TITL   THE CRYSTAL STRUCTURE OF CRAMBIN AT 1.5 ANGSTROMS           
JRNL        TITL 2 RESOLUTION. REFINEMENT, STEREOCHEMISTRY, HYDROGEN           
JRNL        TITL 3 BONDING, DYNAMICS AND COMPARISON WITH THE SOLUTION           
JRNL        TITL 4 STRUCTURE BY NMR SPECTROSCOPY.                                 
JRNL        REF    J.MOL.BIOL.              V. 244  1994                        
JRNL        REFN                   ISSN 0022-2836                                 
JRNL        PMID   7966334                                                        
JRNL        DOI    10.1006/jmbi.1994.0140                                       
REMARK   1                                                                         
REMARK   1 REFERENCE 1                                                            
REMARK   1  AUTH   G.J.HOLLOWAY,T.L.BLUNDELL,G.G.DODSON,                        
REMARK   1  AUTH 2 J.P.WILLIAMS,S.M.McMAHON                                      
REMARK   1  TITL   THE CRYSTAL STRUCTURE OF CRAMBIN AT 1.5 ANGSTROMS           
REMARK   1  TITL 2 RESOLUTION. REFINEMENT, STEREOCHEMISTRY, HYDROGEN           
REMARK   1  TITL 3 BONDING, DYNAMICS AND COMPARISON WITH THE SOLUTION           
REMARK   1  TITL 4 STRUCTURE BY NMR SPECTROSCOPY.                                 
REMARK   1  REF    J.MOL.BIOL.              V. 244  1994                        
REMARK   1  REFN                   ISSN 0022-2836                                 
REMARK   1  PMID   7966334                                                        
REMARK   1  DOI    10.1006/jmbi.1994.0140                                       
REMARK   2                                                                         
REMARK   2 RESOLUTION.    1.50 ANGSTROMS.                                         
REMARK   3                                                                         
REMARK   3 FREE R VALUE: 0.180                                                     
REMARK   3 FREE R VALUE TEST SET SELECTION: RANDOM                               
REMARK   3 B VALUE TYPE: ISOTROPIC                                                 
REMARK   3 OVERALL B VALUE: 12.00                                                  
REMARK   3 B VALUE FROM WILSON PLOT: 11.68                                        
REMARK   3 HIGH RESOLUTION LIMIT: 1.50                                             
REMARK   3 LOW RESOLUTION LIMIT: 8.00                                              
REMARK   3 DATA USED IN REFINEMENT:                                                
REMARK   3 NUMBER OF WORKING REFLECTIONS: 4649                                    
REMARK   3 NUMBER OF TEST REFLECTIONS: 251                                         
REMARK   3 NUMBER OF FREE ATOMS: 0                                                 
REMARK   3 NUMBER OF RESIDUES: 46                                                  
REMARK   3 NUMBER OF NON-HYDROGEN ATOMS: 327                                     
REMARK   3 NUMBER OF HYDROGEN ATOMS: 0                                             
REMARK   3 NUMBER OF SOLVENT ATOMS: 64                                            
REMARK   3 R VALUE: 0.158                                                          
REMARK   3 R FREE: 0.180                                                           
REMARK   3 R WORK: 0.158                                                           
REMARK   3 BOND LENGTHS RMS DEVIATION: 0.010                                      
REMARK   3 BOND ANGLES RMS DEVIATION: 1.500                                       
REMARK   3 PHI PSI RMS DEVIATION: 0.500                                           
REMARK   3 OMEGA RMS DEVIATION: 0.500                                             
REMARK   3 CHIRAL RMS DEVIATION: 0.150                                            
REMARK   3 PLANAR RMS DEVIATION: 0.010                                            
REMARK   3 STERIC HINDERANCE: 0.300                                                
REMARK   3 WATER HYDROGENS: NO                                                     
REMARK   3 HYDROGEN BONDS: NO                                                      
REMARK   3 HYDROGEN BOND TARGETS: NO                                               
REMARK   3 STEREOCHEMICAL TARGETS: YES                                             
REMARK   3 TWINNING: NO                                                             
REMARK   4                                                                         
REMARK   4 COORDINATE ERROR: 0.10 ANGSTROMS.                                       
SEQRES   1 A   46  THR THR CYS CYS ARG SER ALA ARG ASN PHE                 
SEQRES   2 A   46  ASN VAL CYS ARG LEU PRO GLY ALA ALA SER LEU               
SEQRES   3 A   46  VAL SER ASN ARG GLY ALA ILE ILE ILE PRO GLY               
SEQRES   4 A   46  ALA ASN CYS PHE GLY GLY ALA GLN GLY CYS GLY               
CRYST1   40.960   21.180   27.980  90.00  90.00  90.00 P 21 21 21    4          
ORIGX1      1.000000  0.000000  0.000000        0.00000                         
ORIGX2      0.000000  1.000000  0.000000        0.00000                         
ORIGX3      0.000000  0.000000  1.000000        0.00000                         
SCALE1      0.024414  0.000000  0.000000        0.00000                         
SCALE2      0.000000  0.047214  0.000000        0.00000                         
SCALE3      0.000000  0.000000  0.035740        0.00000                         
ATOM      1  N   THR A   1      17.047  13.150   5.791  1.00 17.44           N  
ATOM      2  CA  THR A   1      16.967  12.127   4.705  1.00 14.73           C  
ATOM      3  C   THR A   1      16.515  12.759   3.378  1.00 16.29           C  
ATOM      4  O   THR A   1      16.902  13.930   3.123  1.00 17.42           O  
ATOM      5  CB  THR A   1      18.326  11.497   4.625  1.00 14.18           C  
ATOM      6  OG1 THR A   1      18.399  10.424   3.536  1.00 13.85           O  
ATOM      7  CG2 THR A   1      19.042  12.654   4.195  1.00 14.62           C  
ATOM      8  N   THR A   2      15.668  12.050   2.574  1.00 17.52           N  
ATOM      9  CA  THR A   2      15.269  12.534   1.244  1.00 14.78           C  
ATOM     10  C   THR A   2      15.555  11.533   0.124  1.00 16.75           C  
ATOM     11  O   THR A   2      16.188  10.499   0.309  1.00 16.95           O  
ATOM     12  CB  THR A   2      13.766  12.620   1.345  1.00 13.33           C  
ATOM     13  OG1 THR A   2      13.336  13.744   0.500  1.00 12.80           O  
ATOM     14  CG2 THR A   2      13.477  13.055   2.798  1.00 14.50           C  
ATOM     15  N   CYS A   3      15.179  11.874  -1.100  1.00 18.52           N  
ATOM     16  CA  CYS A   3      15.455  11.020  -2.256  1.00 16.30           C  
ATOM     17  C   CYS A   3      16.904  10.572  -2.389  1.00 19.11           C  
ATOM     18  O   CYS A   3      17.615  11.464  -2.903  1.00 21.12           O  
ATOM     19  CB  CYS A   3      15.138  11.847  -3.523  1.00 14.47           C  
ATOM     20  SG  CYS A   3      13.704  11.250  -4.539  1.00 13.17           S  
ATOM     21  N   CYS A   4      17.325   9.477  -1.783  1.00 19.48           N  
ATOM     22  CA  CYS A   4      18.675   9.125  -1.874  1.00 17.63           C  
ATOM     23  C   CYS A   4      19.572  10.063  -1.149  1.00 19.63           C  
ATOM     24  O   CYS A   4      20.663   9.618  -0.752  1.00 19.11           O  
ATOM     25  CB  CYS A   4      18.998   7.645  -1.487  1.00 15.40           C  
ATOM     26  SG  CYS A   4      20.012   7.188   0.010  1.00 14.77           S  
ATOM     27  N   ARG A   5      19.079  11.303  -0.908  1.00 20.78           N  
ATOM     28  CA  ARG A   5      19.862  12.297  -0.171  1.00 20.15           C  
ATOM     29  C   ARG A   5      21.339  11.972  -0.371  1.00 21.02           C  
ATOM     30  O   ARG A   5      22.130  12.837  -0.076  1.00 21.78           O  
ATOM     31  CB  ARG A   5      19.585  12.313   1.365  1.00 18.55           C  
ATOM     32  CG  ARG A   5      20.095  13.630   1.997  1.00 18.14           C  
ATOM     33  CD  ARG A   5      19.546  13.760   3.421  1.00 19.55           C  
ATOM     34  NE  ARG A   5      20.272  14.878   4.051  1.00 20.80           N  
ATOM     35  CZ  ARG A   5      20.027  16.179   3.904  1.00 21.48           C  
ATOM     36  NH1 ARG A   5      18.957  16.595   3.375  1.00 19.77           N  
ATOM     37  NH2 ARG A   5      20.925  17.059   4.452  1.00 22.42           N  
ATOM     38  N   SER A   6      21.685  10.755  -0.780  1.00 21.74           N  
ATOM     39  CA  SER A   6      23.057  10.319  -1.012  1.00 19.76           C  
ATOM     40  C   SER A   6      24.005  11.153  -0.159  1.00 20.35           C  
ATOM     41  O   SER A   6      25.170  10.722  -0.063  1.00 22.45           O  
ATOM     42  CB  SER A   6      23.280   8.858  -0.523  1.00 17.76           C  
ATOM     43  OG  SER A   6      22.471   8.055  -1.387  1.00 16.50           O  
ATOM     44  N   ALA A   7      23.517  12.317   0.486  1.00 19.64           N  
ATOM     45  CA  ALA A   7      24.330  13.257   1.290  1.00 18.83           C  
ATOM     46  C   ALA A   7      25.806  13.248   0.829  1.00 18.87           C  
ATOM     47  O   ALA A   7      26.468  14.193   1.062  1.00 19.52           O  
ATOM     48  CB  ALA A   7      24.042  12.871   2.742  1.00 19.83           C  
END
`;
