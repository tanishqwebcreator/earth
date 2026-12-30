import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTINENTS_DATA,
  EARTH_LAYERS_DATA,
  OCEANS_DATA,
  SLIDES,
  TOTAL_SLIDES,
} from './slides';

test('presentation contains exactly 16 slides in order', () => {
  assert.equal(TOTAL_SLIDES, 16);
  assert.equal(SLIDES.length, 16);
  SLIDES.forEach((slide, idx) => {
    assert.equal(slide.index, idx);
  });
});

test('slide Earth positions strictly match the requested alternating choreography', () => {
  const expected = [
    'right',  // Opening
    'left',   // 1. Earth – Our Home
    'right',  // 2. Land and Water
    'left',   // 3. Seven Continents
    'right',  // 4. Five Oceans
    'left',   // 5. Population of Earth
    'right',  // 6. How Many Countries?
    'left',   // 7. Inside the Earth
    'right',  // 8. Volcanoes
    'left',   // 9. Rivers and Lakes
    'right',  // 10. Earthquakes and Mountains
    'left',   // 11. Dinosaurs and Ancient Earth
    'right',  // 12. How Old Is Earth?
    'left',   // 13. Day, Night and Seasons
    'right',  // 14. How Can We Protect Earth?
    'center', // Thank You
  ];

  assert.deepEqual(
    SLIDES.map((s) => s.earthPosition),
    expected
  );
});

test('opening and closing slides preserve exact required phrasing', () => {
  const opening = SLIDES[0];
  assert.equal(opening.kicker, 'CLASS 5 PRESENTATION');
  assert.equal(opening.title, 'OUR AMAZING PLANET EARTH');
  assert.equal(opening.subtitle, 'A fun journey through our world');
  assert.equal(opening.presenterLine, 'Presented by: Harshit Sharma');

  const closing = SLIDES[15];
  assert.equal(closing.title, 'Thank You!');
  assert.equal(closing.subtitle, "Let's keep our planet clean, safe and beautiful.");
  assert.ok(closing.closingNote && closing.closingNote.length > 40);
});

test('key educational statistics and domain collections are intact', () => {
  assert.equal(CONTINENTS_DATA.length, 7);
  assert.equal(OCEANS_DATA.length, 5);
  assert.equal(EARTH_LAYERS_DATA.length, 4);

  const landWater = SLIDES.find((s) => s.id === 'land-and-water');
  assert.equal(landWater?.heroStat?.value, '71% / 29%');

  const population = SLIDES.find((s) => s.id === 'population');
  assert.equal(population?.heroStat?.value, '8.3 Billion');

  const countries = SLIDES.find((s) => s.id === 'countries');
  assert.equal(countries?.heroStat?.value, '195');

  const age = SLIDES.find((s) => s.id === 'how-old-is-earth');
  assert.equal(age?.heroStat?.value, '4.54 Billion Years');
});
