import { createHash } from 'node:crypto';
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, extname, resolve } from 'node:path';
import type {
  AgentType,
  ConnectorProfile,
  LoadedProfile,
  NavMeshBuildProfile,
  NavigationAgentProfile,
  PolicyProfile,
  VoxelProfile,
  WalkabilityConfigProfile,
} from './types.js';

const GENERAL_PROFILES = [
  'web-commerce',
  'game-prop',
  'playable-interior',
  'playable-level',
  'ai-raw-gate',
] as const;
const EXAMPLE_PROFILE_PATHS: Record<string, string> = {
  'smogport-slot-50x50': '../examples/custom/smogport-slot-50x50.json',
  'smogport-street-slot-50x50': '../examples/custom/smogport-street-slot-50x50.json',
};
const BUILTIN_PROFILES = new Set<string>(GENERAL_PROFILES);
const LEGACY_PROFILE_ALIASES: Record<string, string> = {
  'prop-asset': 'game-prop',
  'indie-interior': 'playable-interior',
  'webgl-room': 'web-commerce',
};
const warnedProfileAliases = new Set<string>();

function warnProfileAlias(input: string): void {
  const target = LEGACY_PROFILE_ALIASES[input];
  if (!target || warnedProfileAliases.has(input)) return;
  warnedProfileAliases.add(input);
  process.stderr.write(`walkcheck: profile ${input} is deprecated; use ${target}. The old name is accepted for one minor release.\n`);
}
export const DEFAULT_PROFILE = 'playable-interior';
const PROFILE_DIRECTORY = fileURLToPath(new URL('../policy-profiles/', import.meta.url));
const DEFAULT_VOXEL: VoxelProfile = { cellSize: 0.1, cellHeight: 0.1 };
const DEFAULT_NAVMESH_BUILD: Omit<NavMeshBuildProfile, 'detailSampleDistance' | 'detailSampleMaxError'> = {
  minRegionArea: 4,
  mergeRegionArea: 8,
  maxSimplificationError: 1.1,
  maxEdgeLength: 16,
  maxVerticesPerPoly: 6,
};
const DEFAULT_WALKABILITY_CONFIG: WalkabilityConfigProfile = {
  geometry: {
    includeNodePrefixes: [],
    excludeNodePrefixes: ['DECOR_'],
    minimumDimensionMeters: 0.3,
    minimumApproxVolumeM3: 0.003,
    minimumTriangles: 500,
  },
  minimumHoleAreaM2: 0.1,
  minWalkableAreaM2: 0,
  floorTagPrefixes: ['FLOOR_'],
};
const DISABLED_AGENT: NavigationAgentProfile = {
  id: 'disabled',
  name: 'Walkability disabled',
  type: 'custom',
  radius: 0.35,
  height: 1.8,
  maxStepHeight: 0.35,
  maxSlopeDeg: 45,
  minPassageWidth: 0.9,
  voxel: DEFAULT_VOXEL,
  navmesh: { ...DEFAULT_NAVMESH_BUILD, detailSampleDistance: 0.4, detailSampleMaxError: 0.1 },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertOnlyKeys(record: Record<string, unknown>, allowed: readonly string[], label: string): void {
  const allowedKeys = new Set(allowed);
  const unknown = Object.keys(record).filter((key) => !allowedKeys.has(key));
  if (unknown.length > 0) {
    throw new Error(`Profile: unknown fields in ${label}: ${unknown.join(', ')}.`);
  }
}

function readPositiveNumber(record: Record<string, unknown>, key: string, label: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Profile: ${label}.${key} must be a positive number.`);
  }
  return value;
}

function readNonNegativeNumber(record: Record<string, unknown>, key: string, label: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`Profile: ${label}.${key} must be a finite non-negative number.`);
  }
  return value;
}

function readRequiredNodes(value: unknown): PolicyProfile['requiredNodes'] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error('Profile: requiredNodes must be an array.');
  const prefixes = new Set<string>();
  return value.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Profile: requiredNodes[${index}] must be an object.`);
    assertOnlyKeys(item, ['prefix', 'min', 'mustBeReachable'], `requiredNodes[${index}]`);
    if (typeof item.prefix !== 'string' || !item.prefix.trim()) {
      throw new Error(`Profile: requiredNodes[${index}].prefix must be a non-empty string.`);
    }
    const prefix = item.prefix.trim();
    if (prefixes.has(prefix)) throw new Error(`Profile: prefix ${prefix} is duplicated in requiredNodes.`);
    prefixes.add(prefix);
    if (typeof item.min !== 'number' || !Number.isSafeInteger(item.min) || item.min < 0) {
      throw new Error(`Profile: requiredNodes[${index}].min must be a non-negative integer.`);
    }
    if (typeof item.mustBeReachable !== 'boolean') {
      throw new Error(`Profile: requiredNodes[${index}].mustBeReachable must be a boolean.`);
    }
    return { prefix, min: item.min, mustBeReachable: item.mustBeReachable };
  });
}

function parseVoxel(value: unknown, label: string): VoxelProfile {
  if (!isRecord(value)) throw new Error(`Profile: ${label} must contain cellSize and cellHeight.`);
  assertOnlyKeys(value, ['cellSize', 'cellHeight'], label);
  return {
    cellSize: readPositiveNumber(value, 'cellSize', label),
    cellHeight: readPositiveNumber(value, 'cellHeight', label),
  };
}

function parseNavMeshBuild(value: unknown, voxel: VoxelProfile, index: number): NavMeshBuildProfile {
  const label = `agents[${index}].navmesh`;
  if (value !== undefined && !isRecord(value)) throw new Error(`Profile: ${label} must be an object.`);
  const config = isRecord(value) ? value : {};
  assertOnlyKeys(config, [
    'minRegionArea', 'mergeRegionArea', 'maxSimplificationError', 'maxEdgeLength',
    'maxVerticesPerPoly', 'detailSampleDistance', 'detailSampleMaxError',
  ], label);
  const integer = (key: 'minRegionArea' | 'mergeRegionArea', fallback: number): number => {
    const result = config[key] === undefined ? fallback : config[key];
    if (typeof result !== 'number' || !Number.isSafeInteger(result) || result < 0) {
      throw new Error(`Profile: ${label}.${key} must be a non-negative integer.`);
    }
    return result;
  };
  const nonNegative = (key: 'maxSimplificationError' | 'maxEdgeLength' | 'detailSampleDistance' | 'detailSampleMaxError', fallback: number): number => {
    const result = config[key] === undefined ? fallback : config[key];
    if (typeof result !== 'number' || !Number.isFinite(result) || result < 0) {
      throw new Error(`Profile: ${label}.${key} must be a finite non-negative number.`);
    }
    return result;
  };
  const maxVerticesPerPoly = config.maxVerticesPerPoly === undefined
    ? 6
    : config.maxVerticesPerPoly;
  if (typeof maxVerticesPerPoly !== 'number' || !Number.isSafeInteger(maxVerticesPerPoly)
    || maxVerticesPerPoly < 3 || maxVerticesPerPoly > 6) {
    throw new Error(`Profile: ${label}.maxVerticesPerPoly must be an integer from 3 to 6.`);
  }
  return {
    minRegionArea: integer('minRegionArea', DEFAULT_NAVMESH_BUILD.minRegionArea),
    mergeRegionArea: integer('mergeRegionArea', DEFAULT_NAVMESH_BUILD.mergeRegionArea),
    maxSimplificationError: nonNegative('maxSimplificationError', DEFAULT_NAVMESH_BUILD.maxSimplificationError),
    maxEdgeLength: nonNegative('maxEdgeLength', DEFAULT_NAVMESH_BUILD.maxEdgeLength),
    maxVerticesPerPoly,
    detailSampleDistance: nonNegative('detailSampleDistance', voxel.cellSize * 4),
    detailSampleMaxError: nonNegative('detailSampleMaxError', voxel.cellHeight),
  };
}

function parsePrefixList(value: unknown, label: string, fallback: string[]): string[] {
  if (value === undefined) return [...fallback];
  if (!Array.isArray(value)) throw new Error(`Profile: ${label} must be an array of strings.`);
  const prefixes = value.map((prefix, index) => {
    if (typeof prefix !== 'string' || !prefix.trim()) {
      throw new Error(`Profile: ${label}[${index}] must be a non-empty string.`);
    }
    return prefix.trim();
  });
  if (new Set(prefixes).size !== prefixes.length) throw new Error(`Profile: ${label} contains duplicate prefixes.`);
  return prefixes;
}

function parseWalkabilityConfig(value: unknown): WalkabilityConfigProfile {
  if (value !== undefined && !isRecord(value)) throw new Error('Profile: walkabilityConfig must be an object.');
  const config = isRecord(value) ? value : {};
  assertOnlyKeys(config, ['geometry', 'minimumHoleAreaM2', 'minWalkableAreaM2', 'floorTagPrefixes', 'surfaceSampleStepMeters'], 'walkabilityConfig');
  if (config.geometry !== undefined && !isRecord(config.geometry)) {
    throw new Error('Profile: walkabilityConfig.geometry must be an object.');
  }
  const geometry = isRecord(config.geometry) ? config.geometry : {};
  assertOnlyKeys(geometry, [
    'includeNodePrefixes', 'excludeNodePrefixes', 'minimumDimensionMeters',
    'minimumApproxVolumeM3', 'minimumTriangles',
  ], 'walkabilityConfig.geometry');
  const minimumTriangles = geometry.minimumTriangles === undefined
    ? DEFAULT_WALKABILITY_CONFIG.geometry.minimumTriangles
    : geometry.minimumTriangles;
  if (typeof minimumTriangles !== 'number' || !Number.isSafeInteger(minimumTriangles) || minimumTriangles < 0) {
    throw new Error('Profile: walkabilityConfig.geometry.minimumTriangles must be a non-negative integer.');
  }
  const parsed: WalkabilityConfigProfile = {
    geometry: {
      includeNodePrefixes: parsePrefixList(geometry.includeNodePrefixes, 'walkabilityConfig.geometry.includeNodePrefixes', DEFAULT_WALKABILITY_CONFIG.geometry.includeNodePrefixes),
      excludeNodePrefixes: parsePrefixList(geometry.excludeNodePrefixes, 'walkabilityConfig.geometry.excludeNodePrefixes', DEFAULT_WALKABILITY_CONFIG.geometry.excludeNodePrefixes),
      minimumDimensionMeters: geometry.minimumDimensionMeters === undefined
        ? DEFAULT_WALKABILITY_CONFIG.geometry.minimumDimensionMeters
        : readNonNegativeNumber(geometry, 'minimumDimensionMeters', 'walkabilityConfig.geometry'),
      minimumApproxVolumeM3: geometry.minimumApproxVolumeM3 === undefined
        ? DEFAULT_WALKABILITY_CONFIG.geometry.minimumApproxVolumeM3
        : readNonNegativeNumber(geometry, 'minimumApproxVolumeM3', 'walkabilityConfig.geometry'),
      minimumTriangles,
    },
    minimumHoleAreaM2: config.minimumHoleAreaM2 === undefined
      ? DEFAULT_WALKABILITY_CONFIG.minimumHoleAreaM2
      : readNonNegativeNumber(config, 'minimumHoleAreaM2', 'walkabilityConfig'),
    ...(config.minWalkableAreaM2 === undefined
      ? {}
      : { minWalkableAreaM2: readNonNegativeNumber(config, 'minWalkableAreaM2', 'walkabilityConfig') }),
    ...(config.floorTagPrefixes === undefined
      ? {}
      : { floorTagPrefixes: parsePrefixList(config.floorTagPrefixes, 'walkabilityConfig.floorTagPrefixes', DEFAULT_WALKABILITY_CONFIG.floorTagPrefixes ?? ['FLOOR_']) }),
    ...(config.surfaceSampleStepMeters === undefined
      ? {}
      : { surfaceSampleStepMeters: readPositiveNumber(config, 'surfaceSampleStepMeters', 'walkabilityConfig') }),
  };
  return parsed;
}

function hasNonDefaultWalkabilityConfig(config: WalkabilityConfigProfile): boolean {
  const sameList = (left: string[], right: string[]) => left.length === right.length && left.every((item, index) => item === right[index]);
  return !sameList(config.geometry.includeNodePrefixes, DEFAULT_WALKABILITY_CONFIG.geometry.includeNodePrefixes)
    || !sameList(config.geometry.excludeNodePrefixes, DEFAULT_WALKABILITY_CONFIG.geometry.excludeNodePrefixes)
    || config.geometry.minimumDimensionMeters !== DEFAULT_WALKABILITY_CONFIG.geometry.minimumDimensionMeters
    || config.geometry.minimumApproxVolumeM3 !== DEFAULT_WALKABILITY_CONFIG.geometry.minimumApproxVolumeM3
    || config.geometry.minimumTriangles !== DEFAULT_WALKABILITY_CONFIG.geometry.minimumTriangles
    || config.minimumHoleAreaM2 !== DEFAULT_WALKABILITY_CONFIG.minimumHoleAreaM2
    || (config.minWalkableAreaM2 ?? 0) !== (DEFAULT_WALKABILITY_CONFIG.minWalkableAreaM2 ?? 0)
    || !sameList(config.floorTagPrefixes ?? DEFAULT_WALKABILITY_CONFIG.floorTagPrefixes ?? ['FLOOR_'], DEFAULT_WALKABILITY_CONFIG.floorTagPrefixes ?? ['FLOOR_'])
    || config.surfaceSampleStepMeters !== undefined;
}

function parseAgent(value: unknown, index: number, fallbackVoxel?: VoxelProfile): NavigationAgentProfile {
  if (!isRecord(value)) throw new Error(`Profile: agents[${index}] must be an object.`);
  assertOnlyKeys(value, ['id', 'name', 'type', 'radius', 'height', 'maxStepHeight', 'maxSlopeDeg', 'minPassageWidth', 'minDoorWidth', 'voxel', 'navmesh'], `agents[${index}]`);
  if (typeof value.id !== 'string' || !value.id.trim()) throw new Error(`Profile: agents[${index}].id must be a non-empty string.`);
  const id = value.id.trim();
  const name = typeof value.name === 'string' && value.name.trim() ? value.name.trim() : id;
  const types: AgentType[] = ['pedestrian', 'vehicle', 'custom'];
  const type = value.type;
  if (typeof type !== 'string' || !types.includes(type as AgentType)) {
    throw new Error(`Profile: agents[${index}].type must be pedestrian, vehicle, or custom.`);
  }
  const voxel = value.voxel === undefined
    ? fallbackVoxel
    : parseVoxel(value.voxel, `agents[${index}].voxel`);
  if (!voxel) throw new Error(`Profile: agents[${index}].voxel is required when no shared voxel is configured.`);
  if (value.minPassageWidth !== undefined && value.minDoorWidth !== undefined
    && value.minPassageWidth !== value.minDoorWidth) {
    throw new Error(`Profile: agents[${index}] contains conflicting minPassageWidth and minDoorWidth.`);
  }
  const widthKey = value.minPassageWidth === undefined ? 'minDoorWidth' : 'minPassageWidth';
  const parsed: NavigationAgentProfile = {
    id,
    name,
    type: type as AgentType,
    radius: readPositiveNumber(value, 'radius', `agents[${index}]`),
    height: readPositiveNumber(value, 'height', `agents[${index}]`),
    maxStepHeight: readNonNegativeNumber(value, 'maxStepHeight', `agents[${index}]`),
    maxSlopeDeg: readNonNegativeNumber(value, 'maxSlopeDeg', `agents[${index}]`),
    minPassageWidth: readPositiveNumber(value, widthKey, `agents[${index}]`),
    voxel,
    navmesh: parseNavMeshBuild(value.navmesh, voxel, index),
  };
  if (parsed.minPassageWidth < parsed.radius * 2) {
    throw new Error(`Profile: agents[${index}].minPassageWidth cannot be smaller than the agent diameter.`);
  }
  return parsed;
}

function parseLegacyAgent(agent: Record<string, unknown>, voxel: Record<string, unknown>): NavigationAgentProfile {
  const parsedVoxel = parseVoxel(voxel, 'voxel');
  return parseAgent({
    ...agent,
    id: 'pedestrian',
    name: 'Pedestrian',
    type: 'pedestrian',
    minPassageWidth: agent.minPassageWidth ?? agent.minDoorWidth,
    voxel: parsedVoxel,
  }, 0, parsedVoxel);
}

function parseConnectors(
  value: unknown,
  agents: NavigationAgentProfile[],
): ConnectorProfile | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new Error('Profile: connectors must be an object.');
  assertOnlyKeys(value, ['toleranceMeters', 'directionToleranceDeg', 'points', 'routes'], 'connectors');
  if (!Array.isArray(value.points)) throw new Error('Profile: connectors.points must be an array.');
  const toleranceMeters = readNonNegativeNumber(value, 'toleranceMeters', 'connectors');
  const pointIds = new Set<string>();
  const nodeNames = new Set<string>();
  const points = value.points.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Profile: connectors.points[${index}] must be an object.`);
    assertOnlyKeys(item, ['id', 'nodeName', 'position', 'forward'], `connectors.points[${index}]`);
    if (typeof item.id !== 'string' || !item.id.trim()) throw new Error(`Profile: connectors.points[${index}].id is required.`);
    if (typeof item.nodeName !== 'string' || !item.nodeName.trim()) throw new Error(`Profile: connectors.points[${index}].nodeName is required.`);
    const id = item.id.trim();
    const nodeName = item.nodeName.trim();
    if (pointIds.has(id)) throw new Error(`Profile: connector id ${id} is duplicated.`);
    if (nodeNames.has(nodeName)) throw new Error(`Profile: connector nodeName ${nodeName} is duplicated.`);
    pointIds.add(id);
    nodeNames.add(nodeName);
    if (!Array.isArray(item.position) || item.position.length !== 3
      || item.position.some((coordinate) => typeof coordinate !== 'number' || !Number.isFinite(coordinate))) {
      throw new Error(`Profile: connectors.points[${index}].position must contain three finite coordinates in meters.`);
    }
    if (item.forward !== undefined && (!Array.isArray(item.forward) || item.forward.length !== 3
      || item.forward.some((coordinate) => typeof coordinate !== 'number' || !Number.isFinite(coordinate))
      || Math.hypot(...item.forward as [number, number, number]) < 1e-8)) {
      throw new Error(`Profile: connectors.points[${index}].forward must be a non-zero vector of three finite numbers.`);
    }
    return {
      id,
      nodeName,
      position: item.position as [number, number, number],
      ...(item.forward !== undefined ? { forward: item.forward as [number, number, number] } : {}),
    };
  });

  const directionToleranceDeg = value.directionToleranceDeg === undefined
    ? 5
    : readNonNegativeNumber(value, 'directionToleranceDeg', 'connectors');
  if (directionToleranceDeg > 180) throw new Error('Profile: connectors.directionToleranceDeg cannot exceed 180 degrees.');
  if (value.directionToleranceDeg !== undefined && points.every((point) => !point.forward)) {
    throw new Error('Profile: connectors.directionToleranceDeg is set but no connector point has forward.');
  }

  const routeValues = value.routes ?? [];
  if (!Array.isArray(routeValues)) throw new Error('Profile: connectors.routes must be an array.');
  const routes = routeValues.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Profile: connectors.routes[${index}] must be an object.`);
    assertOnlyKeys(item, ['from', 'to', 'agentIds', 'bidirectional'], `connectors.routes[${index}]`);
    if (typeof item.from !== 'string' || !pointIds.has(item.from)) {
      throw new Error(`Profile: connectors.routes[${index}].from must reference an existing connector id.`);
    }
    if (typeof item.to !== 'string' || !pointIds.has(item.to) || item.to === item.from) {
      throw new Error(`Profile: connectors.routes[${index}].to must reference a different connector id.`);
    }
    let agentIds = agents.map((agent) => agent.id);
    if (item.agentIds !== undefined) {
      if (!Array.isArray(item.agentIds) || item.agentIds.some((agentId) => typeof agentId !== 'string')) {
        throw new Error(`Profile: connectors.routes[${index}].agentIds must be an array of strings.`);
      }
      agentIds = item.agentIds as string[];
      if (new Set(agentIds).size !== agentIds.length || agentIds.some((id) => !agents.some((agent) => agent.id === id))) {
        throw new Error(`Profile: connectors.routes[${index}].agentIds contains a duplicate or unknown agent.`);
      }
    }
    if (agentIds.length === 0) throw new Error(`Profile: connectors.routes[${index}] must include at least one agent.`);
    if (item.bidirectional !== undefined && typeof item.bidirectional !== 'boolean') {
      throw new Error(`Profile: connectors.routes[${index}].bidirectional must be a boolean.`);
    }
    return {
      from: item.from,
      to: item.to,
      agentIds,
      bidirectional: item.bidirectional !== false,
    };
  });
  return {
    toleranceMeters,
    ...(points.some((point) => point.forward) ? { directionToleranceDeg } : {}),
    points,
    routes,
  };
}

export function parsePolicyProfile(value: unknown): PolicyProfile {
  if (!isRecord(value)) throw new Error('Profile must be a JSON object.');
  assertOnlyKeys(value, ['id', 'name', 'scope', 'useCase', 'assetType', 'checks', 'requiredNodes', 'walkabilityConfig', 'boundsMeters', 'budgets', 'agents', 'connectors', 'pivotNodeName', 'agent', 'voxel'], 'profile root');
  if (typeof value.id !== 'string' || !value.id.trim()) throw new Error('Profile is missing id.');
  if (typeof value.name !== 'string' || !value.name.trim()) throw new Error('Profile is missing name.');
  const scope = value.scope === undefined ? 'general' : value.scope;
  if (scope !== 'general' && scope !== 'example-game') {
    throw new Error('Profile: scope must be general or example-game.');
  }
  const useCase = value.useCase === undefined ? value.name.trim() : value.useCase;
  if (typeof useCase !== 'string' || !useCase.trim()) {
    throw new Error('Profile: useCase must be a non-empty string when provided.');
  }

  const bounds = isRecord(value.boundsMeters) ? value.boundsMeters : {};
  const budgets = isRecord(value.budgets) ? value.budgets : {};
  if (value.boundsMeters !== undefined && !isRecord(value.boundsMeters)) throw new Error('Profile: boundsMeters must be an object.');
  if (value.budgets !== undefined && !isRecord(value.budgets)) throw new Error('Profile: budgets must be an object.');
  assertOnlyKeys(bounds, ['maxX', 'maxY', 'maxZ', 'maxPivotOffsetMeters', 'maxGroundOffsetMeters', 'minLargestDimensionMeters'], 'boundsMeters');
  assertOnlyKeys(budgets, ['maxTriangles', 'maxTrianglesWarn', 'maxDrawCalls', 'maxVramMB', 'maxTextureSize', 'vramMode', 'textureCompressionRatio'], 'budgets');
  if (value.agent !== undefined && !isRecord(value.agent)) throw new Error('Profile: agent must be an object.');
  if (value.voxel !== undefined && !isRecord(value.voxel)) throw new Error('Profile: voxel must be an object.');
  const legacyAgent = isRecord(value.agent) ? value.agent : null;
  const legacyVoxel = isRecord(value.voxel) ? value.voxel : null;
  if (legacyAgent) assertOnlyKeys(legacyAgent, ['radius', 'height', 'maxStepHeight', 'maxSlopeDeg', 'minDoorWidth', 'minPassageWidth', 'navmesh'], 'agent');
  if (value.agents !== undefined && legacyAgent) {
    throw new Error('Profile: use either the modern agents[] or the legacy agent, not both.');
  }
  if (value.agents === undefined && !legacyAgent && legacyVoxel) {
    throw new Error('Profile: voxel is not used without agent or agents[].');
  }
  const checksValue = value.checks === undefined ? {} : value.checks;
  if (!isRecord(checksValue)) throw new Error('Profile: checks must be an object.');
  assertOnlyKeys(checksValue, ['performance', 'scale', 'pivot', 'walkability', 'connectors', 'aiScaleWarning'], 'checks');
  const performance = checksValue.performance === undefined ? true : checksValue.performance;
  const scale = checksValue.scale === undefined ? true : checksValue.scale;
  const pivot = checksValue.pivot === undefined ? true : checksValue.pivot;
  const walkability = checksValue.walkability === undefined ? true : checksValue.walkability;
  const connectorChecks = checksValue.connectors === undefined ? false : checksValue.connectors;
  const aiScaleWarning = checksValue.aiScaleWarning === undefined ? false : checksValue.aiScaleWarning;
  if (typeof performance !== 'boolean' || typeof scale !== 'boolean' || typeof pivot !== 'boolean'
    || typeof walkability !== 'boolean' || typeof connectorChecks !== 'boolean'
    || typeof aiScaleWarning !== 'boolean') {
    throw new Error('Profile: checks.performance, scale, pivot, walkability, connectors, and aiScaleWarning must be boolean values.');
  }

  const assetTypes = ['generic', 'prop', 'building', 'outdoor'] as const;
  const assetType = value.assetType === undefined ? 'generic' : value.assetType;
  if (typeof assetType !== 'string' || !assetTypes.includes(assetType as typeof assetTypes[number])) {
    throw new Error('Profile: assetType must be generic, prop, building, or outdoor.');
  }

  const requiredNodes = readRequiredNodes(value.requiredNodes);
  const walkabilityConfig = parseWalkabilityConfig(value.walkabilityConfig);
  if (!walkability && requiredNodes.length > 0) {
    throw new Error('Profile: requiredNodes cannot be set when checks.walkability=false because these are L4 rules.');
  }
  if (!walkability && value.agents !== undefined && Array.isArray(value.agents) && value.agents.length > 0) {
    throw new Error('Profile: agents[] cannot be set when checks.walkability=false because agents would not be validated.');
  }
  if (!walkability && legacyAgent) {
    throw new Error('Profile: agent cannot be set when checks.walkability=false because the agent would not be validated.');
  }
  if (!walkability && value.walkabilityConfig !== undefined && hasNonDefaultWalkabilityConfig(walkabilityConfig)) {
    throw new Error('Profile: walkabilityConfig is set but checks.walkability=false; these rules would be ignored.');
  }
  if (!connectorChecks && value.connectors !== undefined) {
    throw new Error('Profile: connectors are set but checks.connectors=false; enable the check or remove connectors.');
  }
  if (!pivot && value.pivotNodeName !== undefined) {
    throw new Error('Profile: pivotNodeName is set but checks.pivot=false; enable the check or remove pivotNodeName.');
  }

  let agents: NavigationAgentProfile[];
  if (value.agents === undefined) {
    if (!legacyAgent || !legacyVoxel) {
      if (walkability) throw new Error('Profile: agents[] or a compatible agent + voxel pair is required when checks.walkability is enabled.');
      agents = [];
    } else {
      agents = [parseLegacyAgent(legacyAgent, legacyVoxel)];
    }
  } else {
    if (!Array.isArray(value.agents)) throw new Error('Profile: agents must be an array.');
    const fallbackVoxel = legacyVoxel ? parseVoxel(legacyVoxel, 'voxel') : undefined;
    if (fallbackVoxel && !value.agents.some((item) => isRecord(item) && item.voxel === undefined)) {
      throw new Error('Profile: the shared voxel is not used by any agent.');
    }
    agents = value.agents.map((item, index) => parseAgent(item, index, fallbackVoxel));
  }
  const agentIds = new Set<string>();
  for (const agent of agents) {
    if (agentIds.has(agent.id)) throw new Error(`Profile: agents.id ${agent.id} is duplicated.`);
    agentIds.add(agent.id);
    if (agent.maxSlopeDeg >= 90) throw new Error(`Profile: agents.${agent.id}.maxSlopeDeg must be less than 90 degrees.`);
  }
  if (walkability && agents.length === 0) throw new Error('Profile: checks.walkability requires at least one agent in agents[].');
  if (connectorChecks && !walkability) throw new Error('Profile: checks.connectors requires checks.walkability=true for route validation.');

  const connectors = parseConnectors(value.connectors, agents);
  if (connectorChecks && (!connectors || connectors.points.length < 2 || connectors.routes.length === 0)) {
    throw new Error('Profile: checks.connectors requires connectors with at least two points and one route.');
  }
  const pivotNodeName = value.pivotNodeName;
  if (pivotNodeName !== undefined && (typeof pivotNodeName !== 'string' || !pivotNodeName.trim())) {
    throw new Error('Profile: pivotNodeName must be a non-empty string.');
  }

  const vramMode = budgets.vramMode === undefined ? 'raw-rgba8' : budgets.vramMode;
  if (vramMode !== 'raw-rgba8' && vramMode !== 'compressed-engine') {
    throw new Error('Profile: budgets.vramMode must be raw-rgba8 or compressed-engine.');
  }
  const textureCompressionRatio = budgets.textureCompressionRatio === undefined
    ? (vramMode === 'compressed-engine' ? 4 : 1)
    : readPositiveNumber(budgets, 'textureCompressionRatio', 'budgets');
  if (textureCompressionRatio < 1) {
    throw new Error('Profile: budgets.textureCompressionRatio must be at least 1.');
  }
  if (vramMode === 'raw-rgba8' && textureCompressionRatio !== 1) {
    throw new Error('Profile: budgets.textureCompressionRatio must be 1 with raw-rgba8.');
  }
  const maxTriangles = readPositiveNumber(budgets, 'maxTriangles', 'budgets');
  const maxTrianglesWarn = budgets.maxTrianglesWarn === undefined
    ? undefined
    : readPositiveNumber(budgets, 'maxTrianglesWarn', 'budgets');
  if (maxTrianglesWarn !== undefined && maxTrianglesWarn > maxTriangles) {
    throw new Error('Profile: budgets.maxTrianglesWarn cannot exceed budgets.maxTriangles.');
  }
  const primaryAgent = agents[0] ?? DISABLED_AGENT;
  const profile: PolicyProfile = {
    id: value.id,
    name: value.name.trim(),
    scope,
    useCase: useCase.trim(),
    assetType: assetType as PolicyProfile['assetType'],
    checks: { performance, scale, pivot, walkability, connectors: connectorChecks, ...(aiScaleWarning ? { aiScaleWarning: true } : {}) },
    requiredNodes,
    walkabilityConfig,
    boundsMeters: {
      maxX: readNonNegativeNumber(bounds, 'maxX', 'boundsMeters'),
      maxY: readNonNegativeNumber(bounds, 'maxY', 'boundsMeters'),
      maxZ: readNonNegativeNumber(bounds, 'maxZ', 'boundsMeters'),
      maxPivotOffsetMeters: readNonNegativeNumber(bounds, 'maxPivotOffsetMeters', 'boundsMeters'),
      maxGroundOffsetMeters: bounds.maxGroundOffsetMeters === undefined
        ? readNonNegativeNumber(bounds, 'maxPivotOffsetMeters', 'boundsMeters')
        : readNonNegativeNumber(bounds, 'maxGroundOffsetMeters', 'boundsMeters'),
      minLargestDimensionMeters: bounds.minLargestDimensionMeters === undefined
        ? 0.05
        : readNonNegativeNumber(bounds, 'minLargestDimensionMeters', 'boundsMeters'),
    },
    budgets: {
      maxTriangles,
      ...(maxTrianglesWarn !== undefined ? { maxTrianglesWarn } : {}),
      maxDrawCalls: readPositiveNumber(budgets, 'maxDrawCalls', 'budgets'),
      maxVramMB: readPositiveNumber(budgets, 'maxVramMB', 'budgets'),
      maxTextureSize: readPositiveNumber(budgets, 'maxTextureSize', 'budgets'),
      vramMode,
      textureCompressionRatio,
    },
    agents,
    ...(connectors ? { connectors } : {}),
    ...(pivotNodeName ? { pivotNodeName: pivotNodeName.trim() } : {}),
    agent: {
      radius: primaryAgent.radius,
      height: primaryAgent.height,
      maxStepHeight: primaryAgent.maxStepHeight,
      maxSlopeDeg: primaryAgent.maxSlopeDeg,
      minDoorWidth: primaryAgent.minPassageWidth,
      navmesh: primaryAgent.navmesh,
    },
    voxel: primaryAgent.voxel,
  };
  return profile;
}

export interface ProfileSummary {
  id: string;
  name: string;
  source: 'built-in' | 'project';
  scope: PolicyProfile['scope'];
  useCase: string;
  enabledLayers: Array<'L0' | 'L1' | 'L2' | 'L3' | 'L4'>;
  boundsRangeMeters: { min: number; max: number };
  requiredNodePrefixes: string[];
  vramMode: NonNullable<PolicyProfile['budgets']['vramMode']>;
  assetType: PolicyProfile['assetType'];
  checks: PolicyProfile['checks'];
  boundsMeters: PolicyProfile['boundsMeters'];
  budgets: PolicyProfile['budgets'];
  requiredNodes: PolicyProfile['requiredNodes'];
  agents: Array<Pick<NavigationAgentProfile, 'id' | 'name' | 'type' | 'radius' | 'height' | 'maxStepHeight' | 'maxSlopeDeg' | 'minPassageWidth' | 'voxel'>>;
  naming: {
    spawnPrefix: 'SPAWN_';
    zonePrefix: 'ZONE_';
    connectorPrefix: 'CONNECTOR_';
    includeNodePrefixes: string[];
    excludeNodePrefixes: string[];
  };
  pivotNodeName?: string;
}

export function builtinProfileNames(): string[] {
  return [...BUILTIN_PROFILES];
}

export function exampleProfileNames(): string[] {
  return Object.keys(EXAMPLE_PROFILE_PATHS);
}

function enabledLayers(profile: PolicyProfile): ProfileSummary['enabledLayers'] {
  const layers: ProfileSummary['enabledLayers'] = ['L0'];
  if (profile.checks.performance) layers.push('L1');
  if (profile.checks.scale || profile.checks.pivot) layers.push('L2');
  if (profile.checks.walkability) layers.push('L3', 'L4');
  return layers;
}

export async function listBuiltinProfileSummaries(): Promise<ProfileSummary[]> {
  return Promise.all(builtinProfileNames().map(async (name) => {
    const { profile } = await loadProfile(name);
    return profileSummary(profile, 'built-in');
  }));
}

function profileSummary(profile: PolicyProfile, source: ProfileSummary['source']): ProfileSummary {
  const maxBound = Math.max(profile.boundsMeters.maxX, profile.boundsMeters.maxY, profile.boundsMeters.maxZ);
  return {
    id: profile.id,
    name: profile.name,
    source,
    scope: profile.scope,
    useCase: profile.useCase,
    enabledLayers: enabledLayers(profile),
    boundsRangeMeters: { min: profile.boundsMeters.minLargestDimensionMeters, max: maxBound },
    requiredNodePrefixes: [...new Set(profile.requiredNodes.map((rule) => rule.prefix))],
    vramMode: profile.budgets.vramMode ?? 'raw-rgba8',
    assetType: profile.assetType,
    checks: profile.checks,
    boundsMeters: profile.boundsMeters,
    budgets: profile.budgets,
    requiredNodes: profile.requiredNodes,
    agents: profile.agents.map((agent) => ({
      id: agent.id,
      name: agent.name,
      type: agent.type,
      radius: agent.radius,
      height: agent.height,
      maxStepHeight: agent.maxStepHeight,
      maxSlopeDeg: agent.maxSlopeDeg,
      minPassageWidth: agent.minPassageWidth,
      voxel: agent.voxel,
    })),
    naming: {
      spawnPrefix: 'SPAWN_',
      zonePrefix: 'ZONE_',
      connectorPrefix: 'CONNECTOR_',
      includeNodePrefixes: profile.walkabilityConfig.geometry.includeNodePrefixes,
      excludeNodePrefixes: profile.walkabilityConfig.geometry.excludeNodePrefixes,
    },
    ...(profile.pivotNodeName ? { pivotNodeName: profile.pivotNodeName } : {}),
  };
}

const PROJECT_PROFILE_DIRECTORY = 'walkcheck.profiles';
const PROFILE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function resolveProfilePath(input: string): Promise<string> {
  warnProfileAlias(input);
  const resolvedInput = LEGACY_PROFILE_ALIASES[input] ?? input;
  if (BUILTIN_PROFILES.has(resolvedInput)) return resolve(PROFILE_DIRECTORY, `${resolvedInput}.json`);
  if (Object.hasOwn(EXAMPLE_PROFILE_PATHS, resolvedInput)) return resolve(PROFILE_DIRECTORY, EXAMPLE_PROFILE_PATHS[resolvedInput]!);

  const explicitPath = resolve(process.cwd(), input);
  if (extname(input).toLowerCase() === '.json' || /[\\/]/.test(input)) return explicitPath;
  if (PROFILE_ID_PATTERN.test(input)) {
    const projectPath = resolve(process.cwd(), PROJECT_PROFILE_DIRECTORY, `${input}.json`);
    if (await exists(projectPath)) return projectPath;
  }
  if (await exists(explicitPath)) return explicitPath;
  return explicitPath;
}

export async function listProfileSummaries(): Promise<ProfileSummary[]> {
  const summaries = await listBuiltinProfileSummaries();
  const ids = new Set(summaries.map((profile) => profile.id));
  for (const id of exampleProfileNames()) ids.add(id);
  const directory = resolve(process.cwd(), PROJECT_PROFILE_DIRECTORY);
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return summaries;
    throw new Error(`Could not list project profiles in ${directory}: ${error instanceof Error ? error.message : String(error)}`);
  }

  for (const entry of entries.filter((item) => item.isFile() && extname(item.name).toLowerCase() === '.json').sort((a, b) => a.name.localeCompare(b.name))) {
    const filePath = resolve(directory, entry.name);
    const { profile } = await loadProfile(filePath);
    const fileId = entry.name.slice(0, -extname(entry.name).length);
    if (!PROFILE_ID_PATTERN.test(fileId)) throw new Error(`Project profile filename must be a simple profile ID: ${entry.name}`);
    if (profile.id !== fileId) throw new Error(`Project profile ${entry.name} declares id "${profile.id}"; its id must match the filename.`);
    if (Object.hasOwn(LEGACY_PROFILE_ALIASES, profile.id)) throw new Error(`Project profile id "${profile.id}" is reserved as a legacy alias.`);
    if (ids.has(profile.id)) throw new Error(`Duplicate profile id "${profile.id}" in ${entry.name}.`);
    ids.add(profile.id);
    summaries.push(profileSummary(profile, 'project'));
  }
  return summaries;
}

export async function createProjectProfile(
  id: string,
  from = 'game-prop',
  options: { outputPath?: string; force?: boolean } = {},
): Promise<string> {
  if (!PROFILE_ID_PATTERN.test(id)) throw new Error('Profile id must start with a letter or number and contain only letters, numbers, underscores, or hyphens (maximum 64 characters).');
  if (BUILTIN_PROFILES.has(id) || Object.hasOwn(EXAMPLE_PROFILE_PATHS, id) || Object.hasOwn(LEGACY_PROFILE_ALIASES, id)) {
    throw new Error(`Profile id "${id}" is reserved by a built-in or example profile.`);
  }
  const sourcePath = await resolveProfilePath(from);
  const sourceText = await readFile(sourcePath, 'utf8');
  let source: unknown;
  try {
    source = JSON.parse(sourceText);
  } catch {
    throw new Error(`Could not read JSON profile: ${sourcePath}`);
  }
  const parsedSource = parsePolicyProfile(source);
  if (!isRecord(source)) throw new Error(`Could not read JSON profile: ${sourcePath}`);
  const custom = {
    ...source,
    id,
    name: id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    useCase: `Custom project profile based on ${parsedSource.id}. Edit budgets and bounds for your target.`,
  };
  parsePolicyProfile(custom);

  const outputPath = resolve(options.outputPath ?? resolve(process.cwd(), PROJECT_PROFILE_DIRECTORY, `${id}.json`));
  await mkdir(dirname(outputPath), { recursive: true });
  try {
    await writeFile(outputPath, `${JSON.stringify(custom, null, 2)}\n`, options.force ? 'utf8' : { encoding: 'utf8', flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Error(`Profile already exists: ${outputPath}. Use --force to replace it.`);
    throw error;
  }
  return outputPath;
}

export async function loadProfile(input = DEFAULT_PROFILE): Promise<LoadedProfile> {
  const path = await resolveProfilePath(input);
  const resolvedInput = LEGACY_PROFILE_ALIASES[input] ?? input;
  if (Object.hasOwn(EXAMPLE_PROFILE_PATHS, resolvedInput)) {
    process.stderr.write(`walkcheck: profile ${resolvedInput} is an example-game contract in examples/custom; create a project profile for production use.\n`);
  }
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch {
    throw new Error(`Could not read JSON profile: ${path}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')) as unknown;
  } catch {
    throw new Error(`Could not read JSON profile: ${path}`);
  }

  const profile = parsePolicyProfile(parsed);
  if (PROFILE_ID_PATTERN.test(resolvedInput) && !BUILTIN_PROFILES.has(resolvedInput)
    && !Object.hasOwn(EXAMPLE_PROFILE_PATHS, resolvedInput)
    && path === resolve(process.cwd(), PROJECT_PROFILE_DIRECTORY, `${resolvedInput}.json`)
    && profile.id !== resolvedInput) {
    throw new Error(`Project profile ${resolvedInput}.json declares id "${profile.id}"; its id must match the filename.`);
  }
  return {
    profile,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}
