import { useState, useRef } from "react";
import {
  LuTrash2,
  LuDownload,
  LuGrid3X3,
  LuBox,
  LuLayers,
  LuRotateCcw,
  LuHammer,
  LuEye,
} from "react-icons/lu";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Grid as DreiGrid, Text } from "@react-three/drei";
import { BUILDING_PIECES, MATERIAL_NAMES } from "./constants";
import { type BuildingPiece } from "./types";
import type * as THREE from "three";

enum BuildingMode {
  BUILD = "build",
  DESTROY = "destroy",
  INSPECT = "inspect",
}

interface PlacedPiece extends BuildingPiece {
  rotation: number; // 0, 90, 180, 270 degrees
  canPlace?: boolean; // For preview validation
}

interface BuildingPieceProps {
  piece: PlacedPiece;
  position: [number, number, number];
  isPreview?: boolean;
  isSelected?: boolean;
}

function BuildingPieceComponent({
  piece,
  position,
  isPreview = false,
  isSelected = false,
}: BuildingPieceProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Apply rotation
  const rotation: [number, number, number] = [
    0,
    (piece.rotation * Math.PI) / 180,
    0,
  ];

  return (
    <group position={position} rotation={rotation}>
      <mesh ref={meshRef} castShadow receiveShadow>
        <boxGeometry args={[piece.width, piece.height, piece.depth]} />
        <meshStandardMaterial
          color={piece.color}
          roughness={0.7}
          metalness={0.2}
          transparent={isPreview}
          opacity={isPreview ? 0.6 : 1.0}
        />
      </mesh>

      {/* Selection highlight: slightly bigger wireframe mesh */}
      {isSelected && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry
            args={[piece.width * 1.02, piece.height * 1.02, piece.depth * 1.02]}
          />
          <meshBasicMaterial
            color="#ffff00"
            wireframe
            transparent
            opacity={0.5}
          />
        </mesh>
      )}

      {!piece.canPlace && isPreview && (
        <Text
          position={[0, piece.height + 0.5, 0]}
          fontSize={0.3}
          color="red"
          anchorX="center"
          anchorY="middle"
        >
          Cannot Place
        </Text>
      )}
    </group>
  );
}

interface SceneProps {
  grid: { [key: string]: PlacedPiece };
  showGrid: boolean;
  currentLayer: number;
  buildingMode: BuildingMode;
  selectedPiece: BuildingPiece;
  pieceRotation: number;
  previewPosition: [number, number, number] | null;
  selectedGridKey: string | null;
  onPlace: (x: number, y: number, z: number) => void;
  onSelect: (key: string | null) => void;
  onHover: (x: number, y: number, z: number) => void;
  onHoverEnd: () => void;
}

function ClickablePlane({
  currentLayer,
  buildingMode,
  onPlace,
  onHover,
  onHoverEnd,
}: {
  currentLayer: number;
  buildingMode: BuildingMode;
  onPlace: (x: number, y: number, z: number) => void;
  onHover: (x: number, y: number, z: number) => void;
  onHoverEnd: () => void;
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

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (buildingMode === BuildingMode.BUILD) {
      const point = event.point;
      const x = Math.round(point.x + 15);
      const y = Math.round(point.z + 15);

      if (x >= 0 && x < 30 && y >= 0 && y < 30) {
        onHover(x, y, currentLayer);
      }
    }
  };

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, currentLayer * 2, 0]}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => onHoverEnd()}
    >
      <planeGeometry args={[30, 30]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}

function Scene({
  grid,
  showGrid,
  currentLayer,
  buildingMode,
  selectedPiece,
  pieceRotation,
  previewPosition,
  selectedGridKey,
  onPlace,
  onSelect,
  onHover,
  onHoverEnd,
}: SceneProps) {
  const handlePieceClick = (key: string, event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();

    const [gx, gy, gz] = key.split(",").map(Number);

    if (buildingMode === BuildingMode.DESTROY) {
      // ask parent to remove the piece at exact coordinates
      onPlace(gx, gy, gz);
    } else if (buildingMode === BuildingMode.INSPECT) {
      onSelect(selectedGridKey === key ? null : key);
    }
  };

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

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
      >
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1a4d2e" />
      </mesh>

      <ClickablePlane
        currentLayer={currentLayer}
        buildingMode={buildingMode}
        onPlace={onPlace}
        onHover={onHover}
        onHoverEnd={onHoverEnd}
      />

      {/* Render placed pieces */}
      {Object.entries(grid).map(([key, piece]) => {
        const [x, y, z] = key.split(",").map(Number);
        const position: [number, number, number] = [
          x - 15,
          z * 2 + piece.height / 2,
          y - 15,
        ];
        return (
          <group key={key} onClick={(e) => handlePieceClick(key, e)}>
            <BuildingPieceComponent
              piece={piece}
              position={position}
              isSelected={selectedGridKey === key}
            />
          </group>
        );
      })}

      {/* Render preview piece */}
      {previewPosition && buildingMode === BuildingMode.BUILD && (
        <BuildingPieceComponent
          piece={{
            ...selectedPiece,
            rotation: pieceRotation,
            canPlace: true, // TODO: Add validation logic
          }}
          position={[
            previewPosition[0] - 15,
            previewPosition[2] * 2 + selectedPiece.height / 2,
            previewPosition[1] - 15,
          ]}
          isPreview={true}
        />
      )}
    </>
  );
}

function App() {
  const [activeCategory, setActiveCategory] = useState("floors");
  const [selectedPiece, setSelectedPiece] = useState(BUILDING_PIECES.floors[0]);
  const [safetyBuffer, setSafetyBuffer] = useState(false);
  const [grid, setGrid] = useState<{ [key: string]: PlacedPiece }>({});
  const [materials, setMaterials] = useState<{ [key: string]: number }>({});
  const [showGrid, setShowGrid] = useState(true);
  const [currentLayer, setCurrentLayer] = useState(0);

  // New building tool states
  const [buildingMode, setBuildingMode] = useState<BuildingMode>(
    BuildingMode.BUILD
  );
  const [pieceRotation, setPieceRotation] = useState(0);
  const [previewPosition, setPreviewPosition] = useState<
    [number, number, number] | null
  >(null);
  const [selectedGridKey, setSelectedGridKey] = useState<string | null>(null);

  const clearGrid = () => {
    setGrid({});
    setMaterials({});
    setSelectedGridKey(null);
  };

  const resetView = () => {
    setCurrentLayer(0);
    setSelectedGridKey(null);
  };

  const rotatePiece = () => {
    setPieceRotation((prev) => (prev + 90) % 360);
  };

  // Find nearest snap point for piece placement (Valheim-style)
  const findNearestSnapPoint = (
    hoverX: number,
    hoverY: number,
    hoverZ: number
  ): [number, number, number] | null => {
    const snapThreshold = 2.5; // Distance within which snapping occurs
    let closestSnapPoint: [number, number, number] | null = null;
    let closestDistance = snapThreshold;

    // If no pieces exist, allow free placement
    if (Object.keys(grid).length === 0) {
      return [hoverX, hoverY, hoverZ];
    }

    // Get dimensions of the piece being placed
    const newPieceWidth = selectedPiece.width;
    const newPieceDepth = selectedPiece.depth;

    // Adjust dimensions based on rotation (90° or 270° swap width and depth)
    const rotatedWidth =
      pieceRotation === 90 || pieceRotation === 270
        ? newPieceDepth
        : newPieceWidth;
    const rotatedDepth =
      pieceRotation === 90 || pieceRotation === 270
        ? newPieceWidth
        : newPieceDepth;

    // Check each existing piece for snap points
    Object.entries(grid).forEach(([key, piece]) => {
      const [px, py, pz] = key.split(",").map(Number);

      // Get existing piece dimensions (considering its rotation)
      const existingWidth =
        piece.rotation === 90 || piece.rotation === 270
          ? piece.depth
          : piece.width;
      const existingDepth =
        piece.rotation === 90 || piece.rotation === 270
          ? piece.width
          : piece.depth;

      // Calculate possible snap positions on all 6 faces of the existing piece
      const snapPositions: Array<[number, number, number]> = [
        // Right face (X+)
        [px + (existingWidth + rotatedWidth) / 2, py, pz],
        // Left face (X-)
        [px - (existingWidth + rotatedWidth) / 2, py, pz],
        // Front face (Y+)
        [px, py + (existingDepth + rotatedDepth) / 2, pz],
        // Back face (Y-)
        [px, py - (existingDepth + rotatedDepth) / 2, pz],
        // Top face (Z+)
        [px, py, pz + 1],
        // Bottom face (Z-)
        [px, py, pz - 1],
      ];

      // Find the closest snap position
      snapPositions.forEach((snapPos) => {
        const distance = Math.sqrt(
          Math.pow(snapPos[0] - hoverX, 2) +
            Math.pow(snapPos[1] - hoverY, 2) +
            Math.pow(snapPos[2] - hoverZ, 2)
        );

        if (distance < closestDistance) {
          closestDistance = distance;
          closestSnapPoint = snapPos;
        }
      });
    });

    // Return snapped position or original if no snap point found
    return closestSnapPoint || [hoverX, hoverY, hoverZ];
  };

  const handleHover = (x: number, y: number, z: number) => {
    if (buildingMode === BuildingMode.BUILD) {
      const snappedPos = findNearestSnapPoint(x, y, z);
      if (snappedPos) {
        setPreviewPosition(snappedPos);
      }
    }
  };

  const handleHoverEnd = () => {
    setPreviewPosition(null);
  };

  const placePiece = (x: number, y: number, z: number) => {
    console.log("placePiece called", x, y, z);
    console.log(materials);

    if (buildingMode === BuildingMode.DESTROY) {
      // Find and remove piece at this position
      const keys = Object.keys(grid);
      for (const key of keys) {
        const [gx, gy, gz] = key.split(",").map(Number);
        if (
          Math.abs(gx - x) < 0.5 &&
          Math.abs(gy - y) < 0.5 &&
          Math.abs(gz - z) < 0.5
        ) {
          removePiece(key);
          break;
        }
      }
      return;
    }

    if (buildingMode !== BuildingMode.BUILD) return;

    // Apply snapping before placement
    const snappedPos = findNearestSnapPoint(x, y, z);
    if (!snappedPos) return;

    const [snappedX, snappedY, snappedZ] = snappedPos;
    const key = `${snappedX},${snappedY},${snappedZ}`;
    const existingPiece = grid[key];

    // Update grid and materials separately
    if (existingPiece) {
      // Remove existing piece
      setGrid((prev) => {
        const newGrid = { ...prev };
        delete newGrid[key];
        return newGrid;
      });
      updateMaterials(existingPiece, "remove");
    } else {
      // Add new piece
      const newPiece = {
        ...selectedPiece,
        rotation: pieceRotation,
      };
      setGrid((prev) => ({
        ...prev,
        [key]: newPiece,
      }));
      updateMaterials(selectedPiece, "add");
    }
  };

  const removePiece = (key: string) => {
    const piece = grid[key];
    if (!piece) return;

    setGrid((prev) => {
      const newGrid = { ...prev };
      delete newGrid[key];
      return newGrid;
    });

    updateMaterials(piece, "remove");

    if (selectedGridKey === key) {
      setSelectedGridKey(null);
    }
  };

  const updateMaterials = (piece: BuildingPiece, action: "add" | "remove") => {
    setMaterials((prev) => {
      const newMaterials = { ...prev };

      Object.entries(piece.materials).forEach(([material, amount]) => {
        if (action === "remove") {
          newMaterials[material] = Math.max(
            0,
            (newMaterials[material] || 0) - amount
          );
          if (newMaterials[material] <= 0) {
            delete newMaterials[material];
          }
        } else {
          newMaterials[material] = (newMaterials[material] || 0) + amount;
        }
      });

      return newMaterials;
    });
  };

  const handleModeChange = (mode: BuildingMode) => {
    setBuildingMode(mode);
    setSelectedGridKey(null);
    setPreviewPosition(null);
  };

  // Keyboard shortcuts
  const handleKeyPress = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "r":
      case "R":
        if (buildingMode === BuildingMode.BUILD) {
          rotatePiece();
        }
        break;
      case "1":
        handleModeChange(BuildingMode.BUILD);
        break;
      case "2":
        handleModeChange(BuildingMode.DESTROY);
        break;
      case "3":
        handleModeChange(BuildingMode.INSPECT);
        break;
    }
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 p-4 md:p-6"
      onKeyDown={handleKeyPress}
      tabIndex={0}
    >
      <div className="max-w-7xl mx-auto">
        <div className="bg-slate-900/90 rounded-lg shadow-2xl p-4 md:p-6 mb-4 md:mb-6 border border-amber-600/30">
          <h1 className="text-2xl md:text-3xl font-bold text-amber-400 mb-2">
            Valheim Building Calculator
          </h1>
          <p className="text-sm md:text-base text-slate-300">
            {buildingMode === BuildingMode.BUILD &&
              "Click to place • R to rotate • Hover to preview"}
            {buildingMode === BuildingMode.DESTROY && "Click pieces to destroy"}
            {buildingMode === BuildingMode.INSPECT && "Click pieces to inspect"}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
          {/* Building Tools & Piece Selection */}
          <div className="lg:col-span-1 bg-slate-900/90 rounded-lg shadow-xl p-4 border border-amber-600/30">
            {/* Building Mode Selection */}
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-amber-400 mb-3">
                Building Tools
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleModeChange(BuildingMode.BUILD)}
                  className={`p-2 rounded flex flex-col items-center gap-1 transition ${
                    buildingMode === BuildingMode.BUILD
                      ? "bg-amber-600 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  <LuHammer size={20} />
                  <span className="text-xs">Build</span>
                </button>
                <button
                  onClick={() => handleModeChange(BuildingMode.DESTROY)}
                  className={`p-2 rounded flex flex-col items-center gap-1 transition ${
                    buildingMode === BuildingMode.DESTROY
                      ? "bg-red-600 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  <LuTrash2 size={20} />
                  <span className="text-xs">Destroy</span>
                </button>
                <button
                  onClick={() => handleModeChange(BuildingMode.INSPECT)}
                  className={`p-2 rounded flex flex-col items-center gap-1 transition ${
                    buildingMode === BuildingMode.INSPECT
                      ? "bg-blue-600 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  <LuEye size={20} />
                  <span className="text-xs">Inspect</span>
                </button>
              </div>
            </div>

            {/* Rotation Controls */}
            {buildingMode === BuildingMode.BUILD && (
              <div className="mb-4 p-3 bg-slate-800 rounded">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-300">
                    Rotation: {pieceRotation}°
                  </span>
                  <button
                    onClick={rotatePiece}
                    className="p-2 bg-amber-600 text-white rounded hover:bg-amber-700 transition"
                    title="Rotate (R)"
                  >
                    <LuRotateCcw size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Selected Piece Info */}
            {selectedGridKey && (
              <div className="mb-4 p-3 bg-blue-900/50 rounded border border-blue-600/30">
                <h4 className="text-sm font-semibold text-blue-400 mb-2">
                  Selected Piece
                </h4>
                <div className="text-xs text-slate-300">
                  <p>{grid[selectedGridKey]?.name}</p>
                  <p>Rotation: {grid[selectedGridKey]?.rotation}°</p>
                  <p>Position: {selectedGridKey}</p>
                </div>
                <button
                  onClick={() => removePiece(selectedGridKey)}
                  className="mt-2 w-full py-1 bg-red-600 text-white rounded hover:bg-red-700 text-xs"
                >
                  Delete Piece
                </button>
              </div>
            )}

            <h2 className="text-lg md:text-xl font-semibold text-amber-400 mb-3 md:mb-4">
              Building Pieces
            </h2>

            <div className="flex flex-wrap gap-2 mb-3 md:mb-4">
              {Object.keys(BUILDING_PIECES).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2 md:px-3 py-1 rounded capitalize text-xs md:text-sm font-medium transition ${
                    activeCategory === cat
                      ? "bg-amber-600 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-64 md:max-h-80 overflow-y-auto">
              {BUILDING_PIECES[activeCategory].map((piece) => (
                <button
                  key={piece.id}
                  onClick={() => setSelectedPiece(piece)}
                  disabled={buildingMode !== BuildingMode.BUILD}
                  className={`w-full p-2 md:p-3 rounded text-left transition ${
                    selectedPiece.id === piece.id &&
                    buildingMode === BuildingMode.BUILD
                      ? "bg-amber-600 text-white shadow-lg"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <LuBox size={16} style={{ color: piece.color }} />
                    <div className="flex-1">
                      <div className="font-medium text-xs md:text-sm">
                        {piece.name}
                      </div>
                      <div className="text-xs opacity-75">
                        {Object.entries(piece.materials)
                          .map(([mat, amt]) => `${MATERIAL_NAMES[mat]} ${amt}`)
                          .join(", ")}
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
              <h2 className="text-lg md:text-xl font-semibold text-amber-400">
                3D View
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-2 rounded transition ${
                    showGrid
                      ? "bg-amber-600 text-white"
                      : "bg-slate-700 text-slate-300"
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
                  buildingMode={buildingMode}
                  selectedPiece={selectedPiece}
                  pieceRotation={pieceRotation}
                  previewPosition={previewPosition}
                  selectedGridKey={selectedGridKey}
                  onPlace={placePiece}
                  onSelect={setSelectedGridKey}
                  onHover={handleHover}
                  onHoverEnd={handleHoverEnd}
                />
              </Canvas>
            </div>

            <div className="mt-3 md:mt-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2 md:gap-3">
                <LuLayers size={16} className="text-amber-400" />
                <span className="text-xs md:text-sm text-slate-300">
                  Layer: {currentLayer}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setCurrentLayer(Math.max(0, currentLayer - 1))
                    }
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
                <p>
                  • Mode:{" "}
                  <span className="text-amber-400 font-medium">
                    {buildingMode}
                  </span>
                </p>
                <p>
                  • Selected:{" "}
                  <span className="text-amber-400 font-medium">
                    {selectedPiece.name}
                  </span>
                </p>
                <p>
                  • Pieces:{" "}
                  <span className="text-amber-400 font-medium">
                    {Object.keys(grid).length}
                  </span>
                </p>
              </div>

              <div className="text-xs text-slate-500 bg-slate-800 p-2 rounded">
                <p>
                  <strong>Shortcuts:</strong> 1-Build • 2-Destroy • 3-Inspect •
                  R-Rotate
                </p>
              </div>
            </div>
          </div>

          {/* Materials - unchanged */}
          <div className="lg:col-span-1 bg-slate-900/90 rounded-lg shadow-xl p-4 border border-amber-600/30">
            <h2 className="text-lg md:text-xl font-semibold text-amber-400 mb-3 md:mb-4">
              Materials
            </h2>

            {Object.keys(materials).length === 0 ? (
              <p className="text-slate-400 text-xs md:text-sm">
                Start building...
              </p>
            ) : (
              <div className="space-y-2 md:space-y-3">
                {Object.entries(materials).map(([mat, amount]) => {
                  const total = safetyBuffer ? amount * 2 : amount;
                  return (
                    <div key={mat} className="bg-slate-800 rounded p-2 md:p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm md:text-base font-medium text-slate-200">
                          {MATERIAL_NAMES[mat]}
                        </span>
                        <span className="text-xl md:text-2xl font-bold text-amber-400">
                          {total}
                        </span>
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
              <h3 className="text-xs md:text-sm font-semibold text-amber-400 mb-2">
                Controls:
              </h3>
              <ul className="text-xs text-slate-400 space-y-1">
                <li>• Click to place/remove</li>
                <li>• Drag to rotate view</li>
                <li>• Scroll to zoom</li>
                <li>• +/- to change layer</li>
                <li>• R to rotate piece</li>
                <li>• 1/2/3 for build modes</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
