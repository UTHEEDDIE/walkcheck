import { it } from 'vitest';
import { generateDemoModels } from './create_demo_models.ts';

it('generates the manual test scenes when explicitly requested', async () => {
  if (process.env.WALKCHECK_WRITE_DEMOS !== '1') return;
  await generateDemoModels();
});
