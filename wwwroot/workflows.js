import { makeNode, normalizeDocument, MAP_FORMAT_VERSION } from './scene-model.js';

const templateDefinitions = {
  blank: {
    name: 'UNTITLED_WORLD',
    objects: [],
  },
  arena: {
    name: 'GRAYBOX_ARENA',
    objects: [
      { id: 'ground', type: 'plane', name: 'Ground', position: [0, 0, 0], scale: [8, 1, 8], preset: 'ground' },
      { id: 'wall_north', type: 'cube', name: 'North Wall', position: [0, 1.5, -12], scale: [24, 3, 1], preset: 'obstacle' },
      { id: 'wall_south', type: 'cube', name: 'South Wall', position: [0, 1.5, 12], scale: [24, 3, 1], preset: 'obstacle' },
      { id: 'wall_east', type: 'cube', name: 'East Wall', position: [12, 1.5, 0], scale: [1, 3, 24], preset: 'obstacle' },
      { id: 'wall_west', type: 'cube', name: 'West Wall', position: [-12, 1.5, 0], scale: [1, 3, 24], preset: 'obstacle' },
      { id: 'spawn', type: 'sphere', name: 'Enemy Spawn', position: [-8, 0.5, 0], preset: 'spawn' },
      { id: 'core', type: 'cube', name: 'Core', position: [8, 0.5, 0], preset: 'core' },
    ],
  },
  room: {
    name: 'ROOM_BLOCKOUT',
    objects: [
      { id: 'ground', type: 'plane', name: 'Floor', position: [0, 0, 0], scale: [4, 1, 4], preset: 'ground' },
      { id: 'wall_north', type: 'cube', name: 'North Wall', position: [0, 1.5, -6], scale: [12, 3, 0.5], preset: 'obstacle' },
      { id: 'wall_south', type: 'cube', name: 'South Wall', position: [0, 1.5, 6], scale: [12, 3, 0.5], preset: 'obstacle' },
      { id: 'wall_east', type: 'cube', name: 'East Wall', position: [6, 1.5, 0], scale: [0.5, 3, 12], preset: 'obstacle' },
      { id: 'wall_west', type: 'cube', name: 'West Wall', position: [-6, 1.5, 0], scale: [0.5, 3, 12], preset: 'obstacle' },
      { id: 'spawn', type: 'sphere', name: 'Spawn Point', position: [0, 0.5, 0], preset: 'spawn' },
    ],
  },
  path: {
    name: 'PATH_TEST',
    objects: [
      { id: 'ground', type: 'plane', name: 'Ground', position: [0, 0, 0], scale: [8, 1, 3], preset: 'ground' },
      { id: 'spawn', type: 'sphere', name: 'Enemy Spawn', position: [-9, 0.5, 0], preset: 'spawn' },
      { id: 'path_1', type: 'sphere', name: 'Path 1', position: [-6, 0.2, 0], preset: 'path' },
      { id: 'path_2', type: 'sphere', name: 'Path 2', position: [0, 0.2, 0], preset: 'path' },
      { id: 'path_3', type: 'sphere', name: 'Path 3', position: [6, 0.2, 0], preset: 'path-end' },
      { id: 'core', type: 'cube', name: 'Core', position: [9, 0.5, 0], preset: 'core' },
    ],
  },
};

export const STARTER_TEMPLATES = [
  { id: 'blank', title: '空白地图', description: '从空场景开始搭建。', count: 0 },
  { id: 'arena', title: '灰盒竞技场', description: '包含地面、围墙、敌人出生点和核心。', count: 7 },
  { id: 'room', title: '室内房间', description: '包含地面、四面墙和一个出生点。', count: 6 },
  { id: 'path', title: '路径测试', description: '包含地面、出生点、三段连通路径和核心。', count: 6 },
];

const presetDefinitions = {
  ground(node) {
    node.color = '#697d78'; node.category = 'geometry'; node.collision = true; node.static = true;
    node.unity.navMesh.role = 'walkable';
  },
  obstacle(node) {
    node.color = '#75828b'; node.category = 'geometry'; node.collision = true; node.static = true;
    node.unity.navMesh.role = 'obstacle';
  },
  decoration(node) {
    node.color = '#d09a62'; node.category = 'decoration'; node.collision = false; node.static = true;
    node.unity.navMesh.role = 'none';
  },
  spawn(node) {
    node.color = '#ff9c63'; node.category = 'waypoint'; node.collision = false; node.prefabType = 'EnemySpawnPoint';
    node.unity.spawnPoint.enabled = true;
  },
  path(node) {
    node.color = '#69e0bf'; node.category = 'waypoint'; node.collision = false; node.prefabType = 'MapForgePathNode';
    node.unity.pathNode.enabled = true; node.unity.pathNode.role = 'node';
  },
  'path-end'(node) {
    node.color = '#69e0bf'; node.category = 'waypoint'; node.collision = false; node.prefabType = 'MapForgePathNode';
    node.unity.pathNode.enabled = true; node.unity.pathNode.role = 'end';
  },
  core(node) {
    node.color = '#ff5f8d'; node.category = 'geometry'; node.collision = true; node.prefabType = 'EnemyCore';
    node.unity.enemyCore.enabled = true;
  },
};

export const PROPERTY_PRESETS = [
  { id: 'ground', label: '地面' },
  { id: 'obstacle', label: '障碍物' },
  { id: 'decoration', label: '装饰物' },
  { id: 'spawn', label: '敌人出生点' },
  { id: 'path', label: '路径节点' },
  { id: 'path-end', label: '路径终点' },
  { id: 'core', label: '核心目标' },
];

export function applyPropertyPreset(node, presetId) {
  const apply = presetDefinitions[presetId];
  if (!apply) throw new Error('未知的属性预设。');
  apply(node);
}

export function createStarterDocument(templateId) {
  const definition = templateDefinitions[templateId];
  if (!definition) throw new Error('未知的起步模板。');
  const objects = definition.objects.map(item => {
    const node = makeNode(item.type, item.id);
    node.name = item.name;
    node.transform.position = [...item.position];
    node.transform.scale = item.scale ? [...item.scale] : [1, 1, 1];
    if (item.preset) applyPropertyPreset(node, item.preset);
    return node;
  });
  const byId = new Map(objects.map(node => [node.id, node]));
  if (templateId === 'path') {
    byId.get('spawn').unity.pathNode.enabled = true;
    byId.get('spawn').unity.pathNode.links = ['path_1'];
    byId.get('path_1').unity.pathNode.links = ['path_2'];
    byId.get('path_2').unity.pathNode.links = ['path_3'];
  }
  return normalizeDocument({ version: MAP_FORMAT_VERSION, name: definition.name, objects });
}

export function inspectMap(doc) {
  const issues = [];
  const add = (id, message, severity = 'warning') => issues.push({ id, message, severity });
  const meshes = doc.objects.filter(node => ['cube', 'sphere', 'cylinder', 'plane'].includes(node.type));
  if (!meshes.length) add(null, '地图没有可见几何体。');
  if (!meshes.some(node => node.type === 'plane' || (node.type === 'cube' && node.transform.scale[1] <= 1)))
    add(null, '没有明显的地面对象。可将平面或薄立方体设为可行走区。');
  if (!doc.objects.some(node => node.unity.spawnPoint.enabled)) add(null, '没有启用的敌人出生点。');
  for (const node of doc.objects) {
    if (node.unity.pathNode.enabled && node.unity.pathNode.role !== 'end' && node.unity.pathNode.links.length === 0)
      add(node.id, `“${node.name}”路径节点没有后续连线。`);
    if (node.unity.prefab.id && !doc.unity.prefabs.some(prefab => prefab.id === node.unity.prefab.id))
      add(node.id, `“${node.name}”引用的 Prefab ID 不在场景 Prefab 库中。`);
    if (node.unity.spawnPoint.enemyPrefabId && !doc.unity.prefabs.some(prefab => prefab.id === node.unity.spawnPoint.enemyPrefabId))
      add(node.id, `“${node.name}”出生点使用的敌人 Prefab 不在场景 Prefab 库中。`);
  }
  return issues;
}
