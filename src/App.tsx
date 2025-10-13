import { useState } from 'react'
import { LuTrash2, LuDownload, LuGrid3X3, LuBox, LuLayers, LuRotateCcw } from 'react-icons/lu';
import { Canvas, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, Grid as DreiGrid } from '@react-three/drei'

const BUILDING_PIECES: { [key: string]: BuildingPiece[] } = {
  floors: [
    { id: 'wood_floor', name: 'Wood Floor', materials: { wood: 2 }, color: '#8B4513', height: 0.1, width: 1, depth: 1 },
    { id: 'stone_floor', name: 'Stone Floor', materials: { stone: 6 }, color: '#696969', height: 0.1, width: 1, depth: 1 },
    { id: 'core_floor', name: 'Core Wood Floor', materials: { coreWood: 3 }, color: '#654321', height: 0.1, width: 1, depth: 1 },
  ],
  walls: [
    { id: 'wood_wall', name: 'Wood Wall', materials: { wood: 2 }, color: '#A0522D', height: 2, width: 1, depth: 0.15 },
    { id: 'stone_wall', name: 'Stone Wall', materials: { stone: 6 }, color: '#808080', height: 2, width: 1, depth: 0.15 },
    { id: 'wood_wall_half', name: 'Wood Wall Half', materials: { wood: 1 }, color: '#CD853F', height: 1, width: 1, depth: 0.15 },
    { id: 'log_wall', name: 'Log Wall', materials: { wood: 4 }, color: '#8B7355', height: 2, width: 1, depth: 0.2 },
  ],
  roofs: [
    { id: 'thatch_roof', name: 'Thatch Roof 45°', materials: { wood: 2 }, color: '#DAA520', height: 0.15, width: 1, depth: 1 },
    { id: 'wood_roof', name: 'Wood Roof 45°', materials: { wood: 3 }, color: '#D2691E', height: 0.15, width: 1, depth: 1 },
    { id: 'darkwood_roof', name: 'Darkwood Roof', materials: { wood: 2, tar: 1 }, color: '#3E2723', height: 0.15, width: 1, depth: 1 },
  ],
  doors: [
    { id: 'wood_door', name: 'Wood Door', materials: { wood: 4 }, color: '#8B6914', height: 2, width: 0.8, depth: 0.15 },
    { id: 'wood_gate', name: 'Wood Gate', materials: { wood: 6, bronze: 4 }, color: '#A0826D', height: 2.5, width: 2, depth: 0.2 },
  ],
  misc: [
    { id: 'wood_beam', name: 'Wood Beam', materials: { wood: 1 }, color: '#8B7D6B', height: 2, width: 0.2, depth: 0.2 },
    { id: 'core_beam', name: 'Core Wood Beam', materials: { coreWood: 2 }, color: '#654321', height: 2, width: 0.25, depth: 0.25 },
    { id: 'wood_stairs', name: 'Wood Stairs', materials: { wood: 4 }, color: '#A0826D', height: 2, width: 1, depth: 1 },
    { id: 'stone_pillar', name: 'Stone Pillar', materials: { stone: 8 }, color: '#778899', height: 4, width: 0.3, depth: 0.3 },
  ],
};

interface BuildingPiece {
  id: string;
  name: string;
  materials: { [key: string]: number };
  color: string;
  height: number;
  width: number;
  depth: number;
}


const MATERIAL_NAMES: { [key: string]: string } = {
  wood: 'Wood',
  stone: 'Stone',
  coreWood: 'Core Wood',
  iron: 'Iron',
  bronze: 'Bronze',
  tar: 'Tar',
};

interface BuildingPieceProps {
  piece: BuildingPiece;
  position: [number, number, number];
}

function BuildingPieceComponent({ piece, position }: BuildingPieceProps) {
  return (
    <mesh 
      position={position}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[piece.width, piece.height, piece.depth]} />
      <meshStandardMaterial 
        color={piece.color}
        roughness={0.7}
        metalness={0.2}
      />
    </mesh>
  );
}

interface SceneProps {
  grid: { [key: string]: BuildingPiece };
  showGrid: boolean;
  currentLayer: number;
  onPlace: (x: number, y: number, z: number) => void;
}

function ClickablePlane({ currentLayer, onPlace }: { 
  currentLayer: number; 
  onPlace: (x: number, y: number, z: number) => void;
}) {
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const point = event.point;
    const x = Math.round(point.x + 15);
    const y = Math.round(point.z + 15);
    
    if (x >= 0 && x < 30 && y >= 0 && y < 30) {
      onPlace(x, y, currentLayer);
    }
  };

  return (
    <mesh 
      rotation={[-Math.PI / 2, 0, 0]} 
      position={[0, currentLayer * 2, 0]} 
      onClick={handleClick}
    >
      <planeGeometry args={[30, 30]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}

function Scene({ grid, showGrid, currentLayer, onPlace }: SceneProps) {
  return (
    <>
      <OrbitControls 
        enableDamping
        dampingFactor={0.05}
        minDistance={5}
        maxDistance={50}
        maxPolarAngle={Math.PI / 2}
      />

      <ambientLight intensity={0.6} />
      <directionalLight
        position={[10, 20, 10]}
        intensity={0.8}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />

      {showGrid && (
        <DreiGrid
          args={[30, 30]}
          cellSize={1}
          cellThickness={0.5}
          cellColor="#444444"
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#666666"
          fadeDistance={50}
          fadeStrength={1}
          infiniteGrid={false}
        />
      )}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1a4d2e" />
      </mesh>

      <ClickablePlane 
        currentLayer={currentLayer}
        onPlace={onPlace}
      />

      {Object.entries(grid).map(([key, piece]) => {
        const [x, y, z] = key.split(',').map(Number);
        const position: [number, number, number] = [
          x - 15,
          z * 2 + piece.height / 2,
          y - 15
        ];
        return <BuildingPieceComponent key={key} piece={piece} position={position} />;
      })}
    </>
  );
}



function App() {
  const [activeCategory, setActiveCategory] = useState('floors');
  const [selectedPiece, setSelectedPiece] = useState(BUILDING_PIECES.floors[0]);
  const [safetyBuffer, setSafetyBuffer] = useState(false);
  const [grid, setGrid] = useState<{ [key: string]: BuildingPiece }>({});
  const [materials, setMaterials] = useState<{ [key: string]: number }>({});
  const [showGrid, setShowGrid] = useState(true);
  const [currentLayer, setCurrentLayer] = useState(0);

  const clearGrid = () => {
    setGrid({});
    setMaterials({});
  };

  const resetView = () => {
    setCurrentLayer(0);
  };

  const placePiece = (x: number, y: number, z: number) => {
    const key = `${x},${y},${z}`;
    
    setGrid(prev => {
      const newGrid = { ...prev };
      
      if (newGrid[key]) {
        // Remove piece if already exists
        delete newGrid[key];
      } else {
        // Add new piece
        newGrid[key] = selectedPiece;
      }
      
      return newGrid;
    });

    // Update materials count
    setMaterials(prev => {
      const newMaterials = { ...prev };
      
      Object.entries(selectedPiece.materials).forEach(([material, amount]) => {
        if (grid[key]) {
          // Removing piece, subtract materials
          newMaterials[material] = (newMaterials[material] || 0) - amount;
          if (newMaterials[material] <= 0) {
            delete newMaterials[material];
          }
        } else {
          // Adding piece, add materials
          newMaterials[material] = (newMaterials[material] || 0) + amount;
        }
      });
      
      return newMaterials;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-slate-900/90 rounded-lg shadow-2xl p-4 md:p-6 mb-4 md:mb-6 border border-amber-600/30">
          <h1 className="text-2xl md:text-3xl font-bold text-amber-400 mb-2">Valheim Building Calculator</h1>
          <p className="text-sm md:text-base text-slate-300">Click to place • Drag to rotate • Mouse wheel to zoom</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
          {/* Piece Selection */}
          <div className="lg:col-span-1 bg-slate-900/90 rounded-lg shadow-xl p-4 border border-amber-600/30">
            <h2 className="text-lg md:text-xl font-semibold text-amber-400 mb-3 md:mb-4">Building Pieces</h2>
            
            <div className="flex flex-wrap gap-2 mb-3 md:mb-4">
              {Object.keys(BUILDING_PIECES).map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2 md:px-3 py-1 rounded capitalize text-xs md:text-sm font-medium transition ${
                    activeCategory === cat
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-64 md:max-h-96 overflow-y-auto">
              {BUILDING_PIECES[activeCategory].map(piece => (
                <button
                  key={piece.id}
                  onClick={() => setSelectedPiece(piece)}
                  className={`w-full p-2 md:p-3 rounded text-left transition ${
                    selectedPiece.id === piece.id
                      ? 'bg-amber-600 text-white shadow-lg'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <LuBox size={16} style={{ color: piece.color }} />
                    <div className="flex-1">
                      <div className="font-medium text-xs md:text-sm">{piece.name}</div>
                      <div className="text-xs opacity-75">
                        {Object.entries(piece.materials).map(([mat, amt]) => 
                          `${MATERIAL_NAMES[mat]} ${amt}`
                        ).join(', ')}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 3D View */}
          <div className="lg:col-span-2 bg-slate-900/90 rounded-lg shadow-xl p-4 border border-amber-600/30">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3 md:mb-4">
              <h2 className="text-lg md:text-xl font-semibold text-amber-400">3D View</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-2 rounded transition ${
                    showGrid ? 'bg-amber-600 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                  title="Toggle Grid"
                >
                  <LuGrid3X3 size={16} />
                </button>
                <button
                  onClick={resetView}
                  className="p-2 bg-slate-700 text-white rounded hover:bg-slate-600 transition"
                  title="Reset View"
                >
                  <LuRotateCcw size={16} />
                </button>
                <button
                  onClick={clearGrid}
                  className="p-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
                  title="Clear All"
                >
                  <LuTrash2 size={16} />
                </button>
              </div>
            </div>

            <div className="w-full h-[400px] md:h-[500px] bg-slate-950 rounded overflow-hidden shadow-inner border-2 border-slate-700">
              <Canvas 
                className="w-full h-full"
                camera={{ position: [20, 20, 20], fov: 60 }}
                shadows
              >
                <Scene 
                  grid={grid}
                  showGrid={showGrid}
                  currentLayer={currentLayer}
                  onPlace={placePiece}
                />
              </Canvas>
            </div>

            <div className="mt-3 md:mt-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2 md:gap-3">
                <LuLayers size={16} className="text-amber-400" />
                <span className="text-xs md:text-sm text-slate-300">Layer: {currentLayer}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentLayer(Math.max(0, currentLayer - 1))}
                    className="px-2 md:px-3 py-1 bg-slate-700 text-white rounded hover:bg-slate-600 text-xs md:text-sm"
                  >
                    -
                  </button>
                  <button
                    onClick={() => setCurrentLayer(currentLayer + 1)}
                    className="px-2 md:px-3 py-1 bg-slate-700 text-white rounded hover:bg-slate-600 text-xs md:text-sm"
                  >
                    +
                  </button>
                </div>
              </div>
              
              <div className="text-xs md:text-sm text-slate-400">
                <p>• Selected: <span className="text-amber-400 font-medium">{selectedPiece.name}</span></p>
                <p>• Pieces: <span className="text-amber-400 font-medium">{Object.keys(grid).length}</span></p>
              </div>
            </div>
          </div>

          {/* Materials */}
          <div className="lg:col-span-1 bg-slate-900/90 rounded-lg shadow-xl p-4 border border-amber-600/30">
            <h2 className="text-lg md:text-xl font-semibold text-amber-400 mb-3 md:mb-4">Materials</h2>

            {Object.keys(materials).length === 0 ? (
              <p className="text-slate-400 text-xs md:text-sm">Start building...</p>
            ) : (
              <div className="space-y-2 md:space-y-3">
                {Object.entries(materials).map(([mat, amount]) => {
                  const total = safetyBuffer ? amount * 2 : amount;
                  return (
                    <div key={mat} className="bg-slate-800 rounded p-2 md:p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm md:text-base font-medium text-slate-200">{MATERIAL_NAMES[mat]}</span>
                        <span className="text-xl md:text-2xl font-bold text-amber-400">{total}</span>
                      </div>
                      {safetyBuffer && (
                        <div className="text-xs text-slate-500 mt-1">
                          Base: {amount} (+100%)
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 md:mt-6 space-y-2 md:space-y-3">
              <label className="flex items-center gap-2 text-xs md:text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={safetyBuffer}
                  className="w-4 h-4"
                  onChange={(e) => setSafetyBuffer(e.target.checked)}
                />
                <span>2x Safety Buffer</span>
              </label>

              <button
                disabled={Object.keys(grid).length === 0}
                className="w-full py-2 bg-amber-600 text-white rounded hover:bg-amber-700 transition disabled:opacity-50 text-xs md:text-sm flex items-center justify-center gap-2"
              >
                <LuDownload size={16} />
                Export Blueprint
              </button>
            </div>

            <div className="mt-4 md:mt-6 p-2 md:p-3 bg-slate-800 rounded border border-slate-700">
              <h3 className="text-xs md:text-sm font-semibold text-amber-400 mb-2">Controls:</h3>
              <ul className="text-xs text-slate-400 space-y-1">
                <li>• Click to place/remove</li>
                <li>• Drag to rotate view</li>
                <li>• Scroll to zoom</li>
                <li>• +/- to change layer</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App
