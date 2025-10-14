export interface BuildingPiece {
  id: string;
  name: string;
  materials: { [key: string]: number };
  color: string;
  height: number;
  width: number;
  depth: number;
}
