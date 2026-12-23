export type Finish = "glossy" | "metallic" | "matte";
export type Appearance = "solid" | "m_performance";
export type Paint = { color: string; finish: Finish; appearance?: Appearance };
export type Vector = [number, number, number];
export type VehicleAsset = {
  id: string;
  path: string;
  scale: number;
  rotation: Vector;
  camera: Vector;
  original: Paint;
  groups: Record<string, Record<string, string[]>>;
  attachments: Record<string, { node: string; position: Vector; rotation: Vector }>;
  capabilities: string[];
  credit: { title: string; author: string; url: string; license: string; license_url: string };
};

export type ViewerAsset = Omit<VehicleAsset, "path" | "credit"> & { path: string | null };
