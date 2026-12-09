export type AssetType = 'generic' | 'prop' | 'building' | 'outdoor';
export type AgentType = 'pedestrian' | 'vehicle' | 'custom';
export type ProfileScope = 'general' | 'example-game';

export interface VoxelProfile {
  cellSize: number;
  cellHeight: number;
}

export interface NavMeshBuildProfile {
  minRegionArea: number;
  mergeRegionArea: number;
  maxSimplificationError: number;
  maxEdgeLength: number;
  maxVerticesPerPoly: number;
  detailSampleDistance: number;
  detailSampleMaxError: number;
}

export interface NavigationAgentProfile {
  id: string;
  name: string;
  type: AgentType;
  radius: number;
  height: number;
  maxStepHeight: number;
  maxSlopeDeg: number;
  minPassageWidth: number;
  voxel: VoxelProfile;
  navmesh: NavMeshBuildProfile;
}

export interface WalkabilityGeometryProfile {
  includeNodePrefixes: string[];
  excludeNodePrefixes: string[];
  minimumDimensionMeters: number;
  minimumApproxVolumeM3: number;
  minimumTriangles: number;
}

export interface WalkabilityConfigProfile {
  geometry: WalkabilityGeometryProfile;
  minimumHoleAreaM2: number;
  /** Minimum total agent-valid navmesh area for a playable slot. 0 disables the check. */
  minWalkableAreaM2?: number;
  /** Node-name prefixes that explicitly mark floor decks (for L3 floor-hole semantics). */
  floorTagPrefixes?: string[];
  surfaceSampleStepMeters?: number;
}

export interface ConnectorPointProfile {
  id: string;
  nodeName: string;
  position: [number, number, number];
  /** Expected world-space direction of this connector's local +Z axis. */
  forward?: [number, number, number];
}

export interface ConnectorRouteProfile {
  from: string;
  to: string;
  agentIds: string[];
  bidirectional: boolean;
}

export interface ConnectorProfile {
  toleranceMeters: number;
  directionToleranceDeg?: number;
  points: ConnectorPointProfile[];
  routes: ConnectorRouteProfile[];
}

export interface PolicyProfile {
  id: string;
  name: string;
  /** General-purpose profiles are starter presets; example-game profiles encode a specific project contract. */
  scope: ProfileScope;
  useCase: string;
  assetType: AssetType;
  checks: {
    performance: boolean;
    scale: boolean;
    pivot: boolean;
    walkability: boolean;
    connectors: boolean;
    /** Warn when an AI-generated asset is likely still normalized to a 0.5-2 m envelope. */
    aiScaleWarning?: boolean;
  };
  requiredNodes: Array<{
    prefix: string;
    min: number;
    mustBeReachable: boolean;
  }>;
  walkabilityConfig: WalkabilityConfigProfile;
  boundsMeters: {
    maxX: number;
    maxY: number;
    maxZ: number;
    maxPivotOffsetMeters: number;
    maxGroundOffsetMeters: number;
    minLargestDimensionMeters: number;
  };
  budgets: {
    maxTriangles: number;
    /** Optional lower threshold that produces a WARN before the hard triangle budget is exceeded. */
    maxTrianglesWarn?: number;
    maxDrawCalls: number;
    maxVramMB: number;
    maxTextureSize: number;
    /** How texture memory is estimated. */
    vramMode?: 'raw-rgba8' | 'compressed-engine';
    /** Compression ratio used by compressed-engine mode (default 4). */
    textureCompressionRatio?: number;
  };
  agents: NavigationAgentProfile[];
  connectors?: ConnectorProfile;
  pivotNodeName?: string;
  /** Compatibility aliases for profiles created before `agents[]` was added. */
  agent: {
    radius: number;
    height: number;
    maxStepHeight: number;
    maxSlopeDeg: number;
    minDoorWidth: number;
    navmesh: NavMeshBuildProfile;
  };
  voxel: {
    cellSize: number;
    cellHeight: number;
  };
}

export interface LoadedProfile {
  profile: PolicyProfile;
  sha256: string;
}

export interface FindingTargets {
  nodeNames?: string[];
  materialNames?: string[];
  /** Texture labels include index, resolution, and estimated RGBA8 cost. */
  textureNames?: string[];
  /** Indexed orphan resources. Labels look like `mesh[2] table`, `material[4] wood`, `accessor[7] POSITION`. */
  resourceNames?: string[];
  /** Orphan image slots. glTF Transform represents an image as a Texture, so an image label may share an index with its texture. */
  imageNames?: string[];
  /** World-space bounds for the named nodes, strongest outlier first. */
  nodeBounds?: Array<{
    name: string;
    path?: string;
    min: [number, number, number];
    max: [number, number, number];
    position: [number, number, number];
    size?: [number, number, number];
  }>;
}

export type RemediationAction =
  | 'decimate'
  | 'merge_primitives'
  | 'reduce_vram'
  | 'resize_texture'
  | 'translate_root'
  | 'apply_scale'
  | 'add_required_node'
  | 'close_opening'
  | 'add_guardrail'
  | 'add_thickness_or_backfaces'
  | 'widen_passage'
  | 'add_uv'
  | 'set_material_opaque'
  | 'disable_double_sided'
  | 'remove_degenerate_triangles'
  | 'repair_geometry'
  | 'prune_resources'
  | 'fix_bounds'
  | 'increase_walkable_area'
  | 'rescale_to_meters';

export interface FindingRemediation {
  action: RemediationAction;
  [key: string]: unknown;
}

export interface Finding {
  ruleId: string;
  layer: 'L0' | 'L1' | 'L2' | 'L3' | 'L4';
  severity: 'ERROR' | 'WARN' | 'INFO';
  measured: number | string;
  limit: number | string;
  position?: [number, number, number];
  agentId?: string;
  targets?: FindingTargets;
  remediation?: FindingRemediation;
  message: string;
  hint: string;
}

export interface SceneMetrics {
  triangles: number;
  drawCalls: number;
  uniqueMaterials: number;
  uniqueTextures: number;
  maxTextureSize: number;
  textureVramMB: number;
  /** Raw RGBA8 + mip estimate before the profile's VRAM mode. */
  textureVramRawMB?: number;
  /** Largest textures by estimated RGBA8 runtime memory, including mip overhead. */
  textureBreakdown?: Array<{
    index: number;
    name: string;
    width: number;
    height: number;
    rgba8MB: number;
    compressedApproxMB: number;
  }>;
  /** Largest sources of draw calls, for agent repair targets. */
  drawCallBreakdown?: Array<{
    nodeName: string;
    materialNames: string[];
    primitives: number;
  }>;
  /** Materials with the most primitives, for draw-call merge targets. */
  drawCallMaterialBreakdown?: Array<{
    materialName: string;
    primitives: number;
  }>;
  /** Largest mesh nodes by triangle count, for decimation targets. */
  triangleBreakdown?: Array<{
    nodeName: string;
    triangles: number;
    primitives: number;
    instances: number;
  }>;
  geometryVramMB: number;
  estimatedVramMB: number;
  floorHoleCount?: number;
  walkableAreaPercent?: number;
  /** Sum of all horizontal source triangles before agent clearance filtering. */
  rawHorizontalAreaM2?: number;
  /** Total area retained in the agent-specific navigation mesh. */
  navmeshAreaM2?: number;
  /** Area of the largest connected navigation-mesh component. */
  mainConnectedAreaM2?: number;
  navmeshPolygons?: number;
  stackedVoxelColumns?: number;
  maxLayersPerColumn?: number;
  navInputTriangles?: number;
  excludedGeometryNodes?: number;
  culledSmallGeometryInstances?: number;
  surfaceSampleStepMeters?: number;
  surfaceSampleCells?: number;
  boundsMeters: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
  };
  activeNodes: number;
}

export interface WalkableMeshData {
  positions: number[];
  indices: number[];
}

export interface AgentAnalysisSummary {
  id: string;
  name: string;
  type: AgentType;
  metrics: Pick<SceneMetrics,
    'floorHoleCount' | 'walkableAreaPercent' | 'rawHorizontalAreaM2' | 'navmeshAreaM2' | 'mainConnectedAreaM2' | 'navmeshPolygons' | 'stackedVoxelColumns' | 'maxLayersPerColumn'
    | 'navInputTriangles' | 'excludedGeometryNodes' | 'culledSmallGeometryInstances'
    | 'surfaceSampleStepMeters' | 'surfaceSampleCells'>;
  walkableMesh: WalkableMeshData;
}

export type CompactAgentAnalysisSummary = Omit<AgentAnalysisSummary, 'walkableMesh'>;

export interface CompactAnalysisReport extends Omit<AnalysisReport, 'agentResults' | 'walkableMesh'> {
  agentResults?: CompactAgentAnalysisSummary[];
  totalFindings?: number;
  findingsTruncated?: boolean;
  waiversApplied?: number;
}

export interface AnalysisReport {
  version: '0.1.0';
  verdict: 'PASS' | 'WARN' | 'REJECT';
  source: string;
  sourceSha256: string | null;
  /** Configured combined limit for the analyzed scene and referenced resources, in MiB. */
  inputLimitMiB?: number;
  /** SHA-256 values for each unique external glTF URI, so later ZIP export can verify the exact analyzed inputs. */
  sourceResources?: Array<{ uri: string; sha256: string; size: number }>;
  profile: string;
  profileName: string;
  profileSha256: string;
  assetType: AssetType;
  checksPerformed: Array<'L0' | 'L1' | 'L2' | 'L3' | 'L4'>;
  profileBounds: PolicyProfile['boundsMeters'];
  profileBudgets: PolicyProfile['budgets'];
  metrics: SceneMetrics | null;
  findings: Finding[];
  /** Optional for reports written before per-agent navigation was introduced. */
  agentResults?: AgentAnalysisSummary[];
  walkableMesh?: WalkableMeshData;
  stoppedAt?: 'L0';
  /** Present only in compact agent reports. */
  totalFindings?: number;
  findingsTruncated?: boolean;
  waiversApplied?: number;
}
