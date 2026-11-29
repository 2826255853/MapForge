import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPropertyPreset, createStarterDocument, inspectMap, PROPERTY_PRESETS, STARTER_TEMPLATES } from '../wwwroot/workflows.js';
import { makeNode } from '../wwwroot/scene-model.js';

test('starter templates create complete, normalized maps', () => {
  assert.equal(STARTER_TEMPLATES.length, 4);
  for (const template of STARTER_TEMPLATES) {
    const doc = createStarterDocument(template.id);
    assert.equal(doc.objects.length, template.count);
    assert.equal(new Set(doc.objects.map(node => node.id)).size, doc.objects.length);
  }
  const path = createStarterDocument('path');
  assert.deepEqual(path.objects.find(node => node.id === 'path_1').unity.pathNode.links, ['path_2']);
  assert.deepEqual(path.objects.find(node => node.id === 'path_2').unity.pathNode.links, ['path_3']);
  assert.deepEqual(path.objects.find(node => node.id === 'spawn').unity.pathNode.links, ['path_1']);
  assert.equal(inspectMap(path).length, 0);
  assert.throws(() => createStarterDocument('missing'), /未知的起步模板/);
});

test('property presets configure common Unity roles and preserve unrelated values', () => {
  const ground = makeNode('plane', 'floor');
  ground.name = 'Custom floor'; ground.tags = ['keep']; ground.transform.position = [3, 0, 2];
  applyPropertyPreset(ground, 'ground');
  assert.equal(ground.name, 'Custom floor');
  assert.deepEqual(ground.tags, ['keep']);
  assert.deepEqual(ground.transform.position, [3, 0, 2]);
  assert.equal(ground.static, true);
  assert.equal(ground.unity.navMesh.role, 'walkable');

  const spawn = makeNode('sphere', 'spawn');
  applyPropertyPreset(spawn, 'spawn');
  assert.equal(spawn.unity.spawnPoint.enabled, true);
  assert.equal(spawn.category, 'waypoint');
  assert.equal(PROPERTY_PRESETS.length, 7);
  assert.throws(() => applyPropertyPreset(spawn, 'missing'), /未知的属性预设/);
});

test('export checks report missing essentials and actionable object issues', () => {
  const empty = inspectMap(createStarterDocument('blank'));
  assert.equal(empty.length, 3);
  assert.ok(empty.some(issue => issue.message.includes('没有可见几何体')));
  assert.ok(empty.some(issue => issue.message.includes('没有启用的敌人出生点')));

  const doc = createStarterDocument('path');
  const second = doc.objects.find(node => node.id === 'path_2');
  second.unity.pathNode.links = [];
  const core = doc.objects.find(node => node.id === 'core');
  core.unity.prefab.id = 'missing_prefab';
  const issues = inspectMap(doc);
  assert.ok(issues.some(issue => issue.id === 'path_2' && issue.message.includes('没有后续连线')));
  assert.ok(issues.some(issue => issue.id === 'core' && issue.message.includes('Prefab ID')));
});
