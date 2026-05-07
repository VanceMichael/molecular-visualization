import { useState, useMemo, useRef, ChangeEvent } from 'react';
import { MoleculeViewer } from './components/MoleculeViewer';
import { parsePDB, samplePDB } from './utils/pdbParser';
import { DisplayMode, MoleculeData, ELEMENT_COLORS } from './types';
import './App.css';

function App() {
  const [moleculeData, setMoleculeData] = useState<MoleculeData>(() => parsePDB(samplePDB));
  const [displayMode, setDisplayMode] = useState<DisplayMode>('ballStick');
  const [fileName, setFileName] = useState<string>('默认示例 (1CRN)');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const elementCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    moleculeData.atoms.forEach(atom => {
      counts[atom.element] = (counts[atom.element] || 0) + 1;
    });
    return counts;
  }, [moleculeData]);

  const bondTypeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    moleculeData.bonds.forEach(bond => {
      counts[bond.type] = (counts[bond.type] || 0) + 1;
    });
    return counts;
  }, [moleculeData]);

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      try {
        const parsed = parsePDB(content);
        if (parsed.atoms.length > 0) {
          setMoleculeData(parsed);
          setFileName(file.name);
        } else {
          alert('无法解析PDB文件，未找到原子数据');
        }
      } catch (error) {
        alert('解析PDB文件时出错');
        console.error(error);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    setMoleculeData(parsePDB(samplePDB));
    setFileName('默认示例 (1CRN)');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const displayModes: { mode: DisplayMode; label: string; description: string }[] = [
    { mode: 'ballStick', label: '球棍模型', description: '经典的原子-化学键显示方式' },
    { mode: 'spaceFilling', label: '空间填充', description: '显示原子的范德华半径' },
    { mode: 'backbone', label: '骨架模型', description: '只显示主链结构' },
  ];

  return (
    <div className="app">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>🧬 分子结构可视化</h1>
          <p className="subtitle">三维分子结构查看器</p>
        </div>

        <div className="section">
          <h3>📁 文件</h3>
          <div className="file-controls">
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdb"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <button
              className="btn btn-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              上传 PDB 文件
            </button>
            <button
              className="btn btn-secondary"
              onClick={handleLoadSample}
            >
              加载示例
            </button>
          </div>
          <p className="file-name">当前文件: {fileName}</p>
        </div>

        <div className="section">
          <h3>🎨 显示模式</h3>
          <div className="mode-buttons">
            {displayModes.map(({ mode, label, description }) => (
              <button
                key={mode}
                className={`mode-btn ${displayMode === mode ? 'active' : ''}`}
                onClick={() => setDisplayMode(mode)}
                title={description}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>📊 分子信息</h3>
          <div className="info-panel">
            <div className="info-item">
              <span className="info-label">原子数量:</span>
              <span className="info-value">{moleculeData.atoms.length}</span>
            </div>
            <div className="info-item">
              <span className="info-label">化学键数量:</span>
              <span className="info-value">{moleculeData.bonds.length}</span>
            </div>
            
            <div className="element-section">
              <h4>元素组成:</h4>
              <div className="element-list">
                {Object.entries(elementCounts).map(([element, count]) => (
                  <div key={element} className="element-item">
                    <div
                      className="element-color"
                      style={{
                        backgroundColor: ELEMENT_COLORS[element] || '#808080',
                        border: element === 'H' || element === 'C' ? '1px solid #666' : 'none',
                      }}
                    />
                    <span className="element-name">{element}</span>
                    <span className="element-count">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {Object.keys(bondTypeCounts).length > 0 && (
              <div className="bond-section">
                <h4>化学键类型:</h4>
                <div className="bond-list">
                  {Object.entries(bondTypeCounts).map(([type, count]) => (
                    <div key={type} className="bond-item">
                      <span className="bond-type">
                        {type === 'single' && '单键'}
                        {type === 'double' && '双键'}
                        {type === 'triple' && '三键'}
                        {type === 'aromatic' && '芳香键'}
                      </span>
                      <span className="bond-count">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="section">
          <h3>🎮 操作说明</h3>
          <div className="help-section">
            <div className="help-item">
              <span className="help-icon">🖱️ 左键拖拽</span>
              <span className="help-text">旋转分子</span>
            </div>
            <div className="help-item">
              <span className="help-icon">🖱️ 右键拖拽</span>
              <span className="help-text">平移视角</span>
            </div>
            <div className="help-item">
              <span className="help-icon">🖱️ 滚轮</span>
              <span className="help-text">缩放视图</span>
            </div>
            <div className="help-item">
              <span className="help-icon">🖱️ 悬停</span>
              <span className="help-text">查看原子信息</span>
            </div>
          </div>
        </div>
      </div>

      <div className="viewer">
        <MoleculeViewer
          moleculeData={moleculeData}
          displayMode={displayMode}
        />
      </div>
    </div>
  );
}

export default App;
