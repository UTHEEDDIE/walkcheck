import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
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

const BUILTIN_PROFILES = new Set([
  'smogport-slot-50x50',
  'smogport-street-slot-50x50',
  'indie-interior',
  'webgl-room',
  'prop-asset',
]);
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
};
const DISABLED_AGENT: NavigationAgentProfile = {
  id: 'disabled',
  name: 'Проходимость отключена',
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
    throw new Error(`Профиль: неизвестные поля в ${label}: ${unknown.join(', ')}.`);
  }
}

function readPositiveNumber(record: Record<string, unknown>, key: string, label: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Профиль: ${label}.${key} должен быть положительным числом.`);
  }
  return value;
}

function readNonNegativeNumber(record: Record<string, unknown>, key: string, label: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`Профиль: ${label}.${key} должен быть конечным неотрицательным числом.`);
  }
  return value;
}

function readRequiredNodes(value: unknown): PolicyProfile['requiredNodes'] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error('Профиль: requiredNodes должен быть массивом.');
  const prefixes = new Set<string>();
  return value.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Профиль: requiredNodes[${index}] должен быть объектом.`);
    assertOnlyKeys(item, ['prefix', 'min', 'mustBeReachable'], `requiredNodes[${index}]`);
    if (typeof item.prefix !== 'string' || !item.prefix.trim()) {
      throw new Error(`Профиль: requiredNodes[${index}].prefix должен быть непустой строкой.`);
    }
    const prefix = item.prefix.trim();
    if (prefixes.has(prefix)) throw new Error(`Профиль: префикс ${prefix} повторяется в requiredNodes.`);
    prefixes.add(prefix);
    if (typeof item.min !== 'number' || !Number.isSafeInteger(item.min) || item.min < 0) {
      throw new Error(`Профиль: requiredNodes[${index}].min должен быть целым неотрицательным числом.`);
    }
    if (typeof item.mustBeReachable !== 'boolean') {
      throw new Error(`Профиль: requiredNodes[${index}].mustBeReachable должен быть логическим значением.`);
    }
    return { prefix, min: item.min, mustBeReachable: item.mustBeReachable };
  });
}

function parseVoxel(value: unknown, label: string): VoxelProfile {
  if (!isRecord(value)) throw new Error(`Профиль: ${label} должен содержать cellSize и cellHeight.`);
  assertOnlyKeys(value, ['cellSize', 'cellHeight'], label);
  return {
    cellSize: readPositiveNumber(value, 'cellSize', label),
    cellHeight: readPositiveNumber(value, 'cellHeight', label),
  };
}

function parseNavMeshBuild(value: unknown, voxel: VoxelProfile, index: number): NavMeshBuildProfile {
  const label = `agents[${index}].navmesh`;
  if (value !== undefined && !isRecord(value)) throw new Error(`Профиль: ${label} должен быть объектом.`);
  const config = isRecord(value) ? value : {};
  assertOnlyKeys(config, [
    'minRegionArea', 'mergeRegionArea', 'maxSimplificationError', 'maxEdgeLength',
    'maxVerticesPerPoly', 'detailSampleDistance', 'detailSampleMaxError',
  ], label);
  const integer = (key: 'minRegionArea' | 'mergeRegionArea', fallback: number): number => {
    const result = config[key] === undefined ? fallback : config[key];
    if (typeof result !== 'number' || !Number.isSafeInteger(result) || result < 0) {
      throw new Error(`Профиль: ${label}.${key} должен быть целым неотрицательным числом.`);
    }
    return result;
  };
  const nonNegative = (key: 'maxSimplificationError' | 'maxEdgeLength' | 'detailSampleDistance' | 'detailSampleMaxError', fallback: number): number => {
    const result = config[key] === undefined ? fallback : config[key];
    if (typeof result !== 'number' || !Number.isFinite(result) || result < 0) {
      throw new Error(`Профиль: ${label}.${key} должен быть конечным неотрицательным числом.`);
    }
    return result;
  };
  const maxVerticesPerPoly = config.maxVerticesPerPoly === undefined
    ? 6
    : config.maxVerticesPerPoly;
  if (typeof maxVerticesPerPoly !== 'number' || !Number.isSafeInteger(maxVerticesPerPoly)
    || maxVerticesPerPoly < 3 || maxVerticesPerPoly > 6) {
    throw new Error(`Профиль: ${label}.maxVerticesPerPoly должен быть целым числом от 3 до 6.`);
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
  if (!Array.isArray(value)) throw new Error(`Профиль: ${label} должен быть массивом строк.`);
  const prefixes = value.map((prefix, index) => {
    if (typeof prefix !== 'string' || !prefix.trim()) {
      throw new Error(`Профиль: ${label}[${index}] должен быть непустой строкой.`);
    }
    return prefix.trim();
  });
  if (new Set(prefixes).size !== prefixes.length) throw new Error(`Профиль: ${label} содержит повторяющиеся префиксы.`);
  return prefixes;
}

function parseWalkabilityConfig(value: unknown): WalkabilityConfigProfile {
  if (value !== undefined && !isRecord(value)) throw new Error('Профиль: walkabilityConfig должен быть объектом.');
  const config = isRecord(value) ? value : {};
  assertOnlyKeys(config, ['geometry', 'minimumHoleAreaM2', 'surfaceSampleStepMeters'], 'walkabilityConfig');
  if (config.geometry !== undefined && !isRecord(config.geometry)) {
    throw new Error('Профиль: walkabilityConfig.geometry должен быть объектом.');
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
    throw new Error('Профиль: walkabilityConfig.geometry.minimumTriangles должен быть целым неотрицательным числом.');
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
    || config.surfaceSampleStepMeters !== undefined;
}

function parseAgent(value: unknown, index: number, fallbackVoxel?: VoxelProfile): NavigationAgentProfile {
  if (!isRecord(value)) throw new Error(`Профиль: agents[${index}] должен быть объектом.`);
  assertOnlyKeys(value, ['id', 'name', 'type', 'radius', 'height', 'maxStepHeight', 'maxSlopeDeg', 'minPassageWidth', 'minDoorWidth', 'voxel', 'navmesh'], `agents[${index}]`);
  if (typeof value.id !== 'string' || !value.id.trim()) throw new Error(`Профиль: agents[${index}].id должен быть непустой строкой.`);
  const id = value.id.trim();
  const name = typeof value.name === 'string' && value.name.trim() ? value.name.trim() : id;
  const types: AgentType[] = ['pedestrian', 'vehicle', 'custom'];
  const type = value.type;
  if (typeof type !== 'string' || !types.includes(type as AgentType)) {
    throw new Error(`Профиль: agents[${index}].type должен быть pedestrian, vehicle или custom.`);
  }
  const voxel = value.voxel === undefined
    ? fallbackVoxel
    : parseVoxel(value.voxel, `agents[${index}].voxel`);
  if (!voxel) throw new Error(`Профиль: agents[${index}].voxel обязателен, если не задан общий voxel.`);
  if (value.minPassageWidth !== undefined && value.minDoorWidth !== undefined
    && value.minPassageWidth !== value.minDoorWidth) {
    throw new Error(`Профиль: agents[${index}] содержит конфликтующие minPassageWidth и minDoorWidth.`);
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
    throw new Error(`Профиль: agents[${index}].minPassageWidth не может быть меньше диаметра агента.`);
  }
  return parsed;
}

function parseLegacyAgent(agent: Record<string, unknown>, voxel: Record<string, unknown>): NavigationAgentProfile {
  const parsedVoxel = parseVoxel(voxel, 'voxel');
  return parseAgent({
    ...agent,
    id: 'pedestrian',
    name: 'Пешеход',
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
  if (!isRecord(value)) throw new Error('Профиль: connectors должен быть объектом.');
  assertOnlyKeys(value, ['toleranceMeters', 'directionToleranceDeg', 'points', 'routes'], 'connectors');
  if (!Array.isArray(value.points)) throw new Error('Профиль: connectors.points должен быть массивом.');
  const toleranceMeters = readNonNegativeNumber(value, 'toleranceMeters', 'connectors');
  const pointIds = new Set<string>();
  const nodeNames = new Set<string>();
  const points = value.points.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Профиль: connectors.points[${index}] должен быть объектом.`);
    assertOnlyKeys(item, ['id', 'nodeName', 'position', 'forward'], `connectors.points[${index}]`);
    if (typeof item.id !== 'string' || !item.id.trim()) throw new Error(`Профиль: connectors.points[${index}].id обязателен.`);
    if (typeof item.nodeName !== 'string' || !item.nodeName.trim()) throw new Error(`Профиль: connectors.points[${index}].nodeName обязателен.`);
    const id = item.id.trim();
    const nodeName = item.nodeName.trim();
    if (pointIds.has(id)) throw new Error(`Профиль: connector id ${id} повторяется.`);
    if (nodeNames.has(nodeName)) throw new Error(`Профиль: connector nodeName ${nodeName} повторяется.`);
    pointIds.add(id);
    nodeNames.add(nodeName);
    if (!Array.isArray(item.position) || item.position.length !== 3
      || item.position.some((coordinate) => typeof coordinate !== 'number' || !Number.isFinite(coordinate))) {
      throw new Error(`Профиль: connectors.points[${index}].position должен содержать три конечных числа в метрах.`);
    }
    if (item.forward !== undefined && (!Array.isArray(item.forward) || item.forward.length !== 3
      || item.forward.some((coordinate) => typeof coordinate !== 'number' || !Number.isFinite(coordinate))
      || Math.hypot(...item.forward as [number, number, number]) < 1e-8)) {
      throw new Error(`Профиль: connectors.points[${index}].forward должен быть ненулевым вектором из трёх конечных чисел.`);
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
  if (directionToleranceDeg > 180) throw new Error('Профиль: connectors.directionToleranceDeg не может быть больше 180°.');
  if (value.directionToleranceDeg !== undefined && points.every((point) => !point.forward)) {
    throw new Error('Профиль: connectors.directionToleranceDeg задан, но ни у одной точки нет forward.');
  }

  const routeValues = value.routes ?? [];
  if (!Array.isArray(routeValues)) throw new Error('Профиль: connectors.routes должен быть массивом.');
  const routes = routeValues.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Профиль: connectors.routes[${index}] должен быть объектом.`);
    assertOnlyKeys(item, ['from', 'to', 'agentIds', 'bidirectional'], `connectors.routes[${index}]`);
    if (typeof item.from !== 'string' || !pointIds.has(item.from)) {
      throw new Error(`Профиль: connectors.routes[${index}].from должен ссылаться на существующий connector id.`);
    }
    if (typeof item.to !== 'string' || !pointIds.has(item.to) || item.to === item.from) {
      throw new Error(`Профиль: connectors.routes[${index}].to должен ссылаться на другой connector id.`);
    }
    let agentIds = agents.map((agent) => agent.id);
    if (item.agentIds !== undefined) {
      if (!Array.isArray(item.agentIds) || item.agentIds.some((agentId) => typeof agentId !== 'string')) {
        throw new Error(`Профиль: connectors.routes[${index}].agentIds должен быть массивом строк.`);
      }
      agentIds = item.agentIds as string[];
      if (new Set(agentIds).size !== agentIds.length || agentIds.some((id) => !agents.some((agent) => agent.id === id))) {
        throw new Error(`Профиль: connectors.routes[${index}].agentIds содержит повтор или неизвестного агента.`);
      }
    }
    if (agentIds.length === 0) throw new Error(`Профиль: connectors.routes[${index}] должен включать хотя бы одного агента.`);
    if (item.bidirectional !== undefined && typeof item.bidirectional !== 'boolean') {
      throw new Error(`Профиль: connectors.routes[${index}].bidirectional должен быть логическим значением.`);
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
  if (!isRecord(value)) throw new Error('Профиль должен быть JSON-объектом.');
  assertOnlyKeys(value, ['id', 'name', 'assetType', 'checks', 'requiredNodes', 'walkabilityConfig', 'boundsMeters', 'budgets', 'agents', 'connectors', 'pivotNodeName', 'agent', 'voxel'], 'корне профиля');
  if (typeof value.id !== 'string' || !value.id.trim()) throw new Error('В профиле отсутствует id.');
  if (typeof value.name !== 'string' || !value.name.trim()) throw new Error('В профиле отсутствует name.');

  const bounds = isRecord(value.boundsMeters) ? value.boundsMeters : {};
  const budgets = isRecord(value.budgets) ? value.budgets : {};
  if (value.boundsMeters !== undefined && !isRecord(value.boundsMeters)) throw new Error('Профиль: boundsMeters должен быть объектом.');
  if (value.budgets !== undefined && !isRecord(value.budgets)) throw new Error('Профиль: budgets должен быть объектом.');
  assertOnlyKeys(bounds, ['maxX', 'maxY', 'maxZ', 'maxPivotOffsetMeters', 'maxGroundOffsetMeters', 'minLargestDimensionMeters'], 'boundsMeters');
  assertOnlyKeys(budgets, ['maxTriangles', 'maxDrawCalls', 'maxVramMB', 'maxTextureSize'], 'budgets');
  if (value.agent !== undefined && !isRecord(value.agent)) throw new Error('Профиль: agent должен быть объектом.');
  if (value.voxel !== undefined && !isRecord(value.voxel)) throw new Error('Профиль: voxel должен быть объектом.');
  const legacyAgent = isRecord(value.agent) ? value.agent : null;
  const legacyVoxel = isRecord(value.voxel) ? value.voxel : null;
  if (legacyAgent) assertOnlyKeys(legacyAgent, ['radius', 'height', 'maxStepHeight', 'maxSlopeDeg', 'minDoorWidth', 'minPassageWidth', 'navmesh'], 'agent');
  if (value.agents !== undefined && legacyAgent) {
    throw new Error('Профиль: используйте либо новый agents[], либо старый agent, но не оба формата одновременно.');
  }
  if (value.agents === undefined && !legacyAgent && legacyVoxel) {
    throw new Error('Профиль: voxel без agent или agents[] не используется.');
  }
  const checksValue = value.checks === undefined ? {} : value.checks;
  if (!isRecord(checksValue)) throw new Error('Профиль: checks должен быть объектом.');
  assertOnlyKeys(checksValue, ['performance', 'scale', 'pivot', 'walkability', 'connectors'], 'checks');
  const performance = checksValue.performance === undefined ? true : checksValue.performance;
  const scale = checksValue.scale === undefined ? true : checksValue.scale;
  const pivot = checksValue.pivot === undefined ? true : checksValue.pivot;
  const walkability = checksValue.walkability === undefined ? true : checksValue.walkability;
  const connectorChecks = checksValue.connectors === undefined ? false : checksValue.connectors;
  if (typeof performance !== 'boolean' || typeof scale !== 'boolean' || typeof pivot !== 'boolean'
    || typeof walkability !== 'boolean' || typeof connectorChecks !== 'boolean') {
    throw new Error('Профиль: checks.performance, scale, pivot, walkability и connectors должны быть логическими значениями.');
  }

  const assetTypes = ['generic', 'prop', 'building', 'outdoor'] as const;
  const assetType = value.assetType === undefined ? 'generic' : value.assetType;
  if (typeof assetType !== 'string' || !assetTypes.includes(assetType as typeof assetTypes[number])) {
    throw new Error('Профиль: assetType должен быть generic, prop, building или outdoor.');
  }

  const requiredNodes = readRequiredNodes(value.requiredNodes);
  const walkabilityConfig = parseWalkabilityConfig(value.walkabilityConfig);
  if (!walkability && requiredNodes.length > 0) {
    throw new Error('Профиль: requiredNodes нельзя задавать при checks.walkability=false, так как это правила L4.');
  }
  if (!walkability && value.agents !== undefined && Array.isArray(value.agents) && value.agents.length > 0) {
    throw new Error('Профиль: agents[] нельзя задавать при checks.walkability=false, так как агенты не будут проверяться.');
  }
  if (!walkability && legacyAgent) {
    throw new Error('Профиль: agent нельзя задавать при checks.walkability=false, так как агент не будет проверяться.');
  }
  if (!walkability && value.walkabilityConfig !== undefined && hasNonDefaultWalkabilityConfig(walkabilityConfig)) {
    throw new Error('Профиль: walkabilityConfig задан, но checks.walkability=false; эти правила не будут применены.');
  }
  if (!connectorChecks && value.connectors !== undefined) {
    throw new Error('Профиль: connectors заданы, но checks.connectors=false; включите проверку или удалите connectors.');
  }
  if (!pivot && value.pivotNodeName !== undefined) {
    throw new Error('Профиль: pivotNodeName задан, но checks.pivot=false; включите проверку или удалите pivotNodeName.');
  }

  let agents: NavigationAgentProfile[];
  if (value.agents === undefined) {
    if (!legacyAgent || !legacyVoxel) {
      if (walkability) throw new Error('Профиль: нужен agents[] или совместимая пара agent и voxel, когда checks.walkability включён.');
      agents = [];
    } else {
      agents = [parseLegacyAgent(legacyAgent, legacyVoxel)];
    }
  } else {
    if (!Array.isArray(value.agents)) throw new Error('Профиль: agents должен быть массивом.');
    const fallbackVoxel = legacyVoxel ? parseVoxel(legacyVoxel, 'voxel') : undefined;
    if (fallbackVoxel && !value.agents.some((item) => isRecord(item) && item.voxel === undefined)) {
      throw new Error('Профиль: общий voxel не используется ни одним агентом.');
    }
    agents = value.agents.map((item, index) => parseAgent(item, index, fallbackVoxel));
  }
  const agentIds = new Set<string>();
  for (const agent of agents) {
    if (agentIds.has(agent.id)) throw new Error(`Профиль: agents.id ${agent.id} повторяется.`);
    agentIds.add(agent.id);
    if (agent.maxSlopeDeg >= 90) throw new Error(`Профиль: agents.${agent.id}.maxSlopeDeg должен быть меньше 90°.`);
  }
  if (walkability && agents.length === 0) throw new Error('Профиль: для checks.walkability нужен хотя бы один агент в agents[].');
  if (connectorChecks && !walkability) throw new Error('Профиль: checks.connectors требует checks.walkability=true для проверки маршрутов.');

  const connectors = parseConnectors(value.connectors, agents);
  if (connectorChecks && (!connectors || connectors.points.length < 2 || connectors.routes.length === 0)) {
    throw new Error('Профиль: checks.connectors требует connectors с двумя точками и минимум одним маршрутом.');
  }
  const pivotNodeName = value.pivotNodeName;
  if (pivotNodeName !== undefined && (typeof pivotNodeName !== 'string' || !pivotNodeName.trim())) {
    throw new Error('Профиль: pivotNodeName должен быть непустой строкой.');
  }

  const primaryAgent = agents[0] ?? DISABLED_AGENT;
  const profile: PolicyProfile = {
    id: value.id,
    name: value.name,
    assetType: assetType as PolicyProfile['assetType'],
    checks: { performance, scale, pivot, walkability, connectors: connectorChecks },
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
      maxTriangles: readPositiveNumber(budgets, 'maxTriangles', 'budgets'),
      maxDrawCalls: readPositiveNumber(budgets, 'maxDrawCalls', 'budgets'),
      maxVramMB: readPositiveNumber(budgets, 'maxVramMB', 'budgets'),
      maxTextureSize: readPositiveNumber(budgets, 'maxTextureSize', 'budgets'),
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

export async function listBuiltinProfileSummaries(): Promise<ProfileSummary[]> {
  return Promise.all(builtinProfileNames().map(async (name) => {
    const { profile } = await loadProfile(name);
    return {
      id: profile.id,
      name: profile.name,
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
  }));
}

export async function loadProfile(input = 'smogport-slot-50x50'): Promise<LoadedProfile> {
  const path = BUILTIN_PROFILES.has(input)
    ? resolve(PROFILE_DIRECTORY, `${input}.json`)
    : resolve(process.cwd(), input);
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch {
    throw new Error(`Не удалось прочитать JSON-профиль: ${path}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString('utf8')) as unknown;
  } catch {
    throw new Error(`Не удалось прочитать JSON-профиль: ${path}`);
  }

  return {
    profile: parsePolicyProfile(parsed),
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}
