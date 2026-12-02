// Which cuisine a recipe is filed under (scripts/cuisine.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuisineInName, cuisineOf, foldCuisine } from './cuisine.mjs';

test('labels as sites write them fold into one name', () => {
  // 2026-11-19: Hebbar's Kitchen's states, cities, Hindi and misspellings; baking sites' "Cake" and "Cookies"
  for (const label of ['Karnataka', 'Gujurati', 'Mumbai Street Food', 'भारतीय', 'Indain']) assert.equal(foldCuisine(label), 'Indian', label);
  assert.equal(foldCuisine('दक्षिण भारतीय'), 'South Indian');
  assert.equal(foldCuisine('Indo-Chinease'), 'Indo Chinese');
  assert.equal(foldCuisine('Fiipino'), 'Filipino');
  for (const label of ['Cake', 'Cookies', 'Chocolate', 'Main Course', 'Street Food', 'Instant Pot']) assert.equal(foldCuisine(label), '', label);
  assert.equal(foldCuisine('American/Chinese'), 'Chinese American');
  assert.equal(foldCuisine('Italian-esque'), 'Italian');
  assert.equal(foldCuisine('Thai-ish'), 'Thai');
  assert.equal(foldCuisine('Greek(ish)'), 'Greek');
  assert.equal(foldCuisine('French-style'), 'French');
  assert.equal(foldCuisine('Portuguese inspired'), 'Portuguese');
  assert.equal(foldCuisine('Modern Vietnamese'), 'Vietnamese');
  assert.equal(foldCuisine('lebanese'), 'Lebanese');
  assert.equal(foldCuisine('Taiwanese/Chinese'), 'Taiwanese');
});

test('typos are fixed, and "ish" is only cut when it was added', () => {
  assert.equal(foldCuisine('Snanish'), 'Spanish');
  assert.equal(foldCuisine('Turkish Cuisine'), 'Turkish');
  assert.equal(foldCuisine('Thai Recipes'), 'Thai');
  for (const label of ['Southern Turkish Cuisine', 'Regional Turkish Cuisine - Antakya Cuisine', 'Southern Turkish Cusine', 'Turkish cuisine']) assert.equal(foldCuisine(label), 'Turkish', label);
  assert.equal(foldCuisine('Turkish Regional Cuisine - Antakya Cuisine'), 'Turkish');
  assert.equal(foldCuisine('asian fusioin'), 'Asian');
  assert.equal(foldCuisine('Europian/Japanese'), 'European');
  assert.equal(foldCuisine('Spanish'), 'Spanish');
  assert.equal(foldCuisine('British'), 'British');
  assert.equal(foldCuisine('Turkish'), 'Turkish');
});

test('labels that are not a cuisine leave the recipe without one', () => {
  for (const label of ['Christmas', 'Dog Food', 'Baking', 'Desserts', 'Any flavour you want!', 'gluten free', 'Gluten-Free', '']) assert.equal(foldCuisine(label), '', label);
});

test('a site’s usual cuisine does not override a name that leads with another', () => {
  assert.equal(cuisineOf('Thai', 'Thai', 'Filipino Chicken Adobo'), 'Filipino');
  assert.equal(cuisineOf('Thai', 'Thai', 'Nasi Goreng (Indonesian Fried Rice) Recipe'), 'Indonesian');
  assert.equal(cuisineOf('Thai', 'Thai', 'Pancit Canton - Filipino Egg Noodle Stir-Fry'), 'Filipino');
  assert.equal(cuisineOf('Thai', 'Thai', 'Japanese Curry from Scratch!'), 'Japanese');
  assert.equal(cuisineOf('Thai', 'Thai', 'Mapo Tofu'), 'Chinese');
  assert.equal(cuisineOf('', 'Thai', 'Mapo Tofu'), 'Chinese');
});

test('...but a cuisine that only describes an ingredient is not the dish’s cuisine', () => {
  assert.equal(cuisineOf('Thai', 'Thai', 'Chinese Sausage Fried Rice ข้าวผัดกุนเชียง'), 'Thai');
  assert.equal(cuisineOf('Thai', 'Thai', 'Gai Lan Oyster Sauce Stir-Fry (Chinese Broccoli)'), 'Thai');
  assert.equal(cuisineOf('Thai', 'Thai', 'American Fried Rice ข้าวผัดอเมริกัน'), 'Thai');
  assert.equal(cuisineOf('Japanese', 'Japanese', 'Chinese Cabbage and Apple Salad'), 'Japanese');
  assert.equal(cuisineOf('Thai', 'Thai', 'Pad Thai'), 'Thai');
  assert.equal(cuisineInName('Lychee Fried Rice w/ Chinese BBQ Pork'), '');
});

test('a name that says the site’s usual cuisine is that cuisine, whatever the label', () => {
  assert.equal(cuisineOf('Chinese', 'Japanese', 'Japanese Style Mapo Tofu (Mabodofu)'), 'Japanese');
  assert.equal(cuisineOf('Chinese', 'Thai', 'Stir Fried Turnip Cake (lo bak go) - Thai Style'), 'Thai');
});

test('a site’s own label stands when the site has no usual cuisine, or the name says nothing', () => {
  assert.equal(cuisineOf('Chinese', '', 'Japanese Style Mapo Tofu'), 'Chinese');
  assert.equal(cuisineOf('Chinese', 'Japanese', 'Ebi Chili'), 'Chinese');
  assert.equal(cuisineOf('', '', 'Mapo Tofu'), '');
});

test('sub-cuisines: only pairs the index has both halves of', async () => {
  const { PARENTS, parentsAmong } = await import('./cuisine.mjs');
  assert.deepEqual(parentsAmong(['Indian', 'South Indian', 'Cantonese']), { 'South Indian': 'Indian' });
  assert.deepEqual(parentsAmong([]), {});
  // A parent is never itself filed under something, so the list is one level deep
  for (const parent of Object.values(PARENTS)) assert.equal(PARENTS[parent], undefined, parent);
});

test('broad labels are not cuisines: the name, the dish or a fitting site default decides, else none', () => {
  // Kyle, 2026-12-01: "Asian is not a cuisine".
  assert.equal(cuisineOf('Asian', 'Vietnamese', 'Air Fryer Lemongrass Pork Ribs'), 'Vietnamese', 'a site whose usual cuisine is Asian keeps it');
  assert.equal(cuisineOf('Asian', '', 'Banh Bao (Vietnamese Steamed Pork Buns)'), 'Vietnamese', 'the name says it');
  assert.equal(cuisineOf('Asian', '', 'Weeknight 20 Minute Pad Thai'), 'Thai', 'the dish belongs to one place');
  assert.equal(cuisineOf('Asian', '', 'Asian Beef Bowls'), '', 'nothing to go on: no cuisine');
  assert.equal(cuisineOf('Asian', 'French', 'Asian Glazed Salmon'), '', 'a usual cuisine from elsewhere does not stand in');
  assert.equal(cuisineOf('Western', '', 'Chicken Pot Pie'), '');
  assert.equal(cuisineOf('International', 'Indian', 'Pasta in Red Sauce'), '', 'International never takes the site default');
  assert.equal(cuisineOf('Asian Fusion', 'Japanese', 'Mentaiko Pasta'), 'Japanese');
  assert.equal(cuisineOf('Fusion', '', 'Kimchi Quesadillas'), '');
  assert.equal(cuisineOf('Italian-Japanese Fusion', 'Japanese', 'Mentaiko Spaghetti'), '', 'a named fusion is a fusion too');
  assert.equal(cuisineOf('Japanese Fusion', '', 'Japanese Curry Doria'), 'Japanese', 'the name still decides');
  assert.equal(cuisineOf('Thai', '', 'Pad Thai'), 'Thai', 'a real label is untouched');
  assert.equal(cuisineOf('Central Asian, Uzbek', '', 'Plov'), 'Uzbek', 'the first real cuisine among several labels');
  assert.equal(cuisineOf('Central Asian, Kazakh, Russian, Uzbek', '', 'Manti'), 'Kazakh');
  assert.equal(cuisineOf('Central Asian', '', 'Samsa'), '', 'a broad label alone');
});
