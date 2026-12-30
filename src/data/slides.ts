export type EarthSide = 'left' | 'right' | 'center';
export type SlideTheme = 'dark' | 'light';

export type SlideVisualType =
  | 'opening'
  | 'earth-home'
  | 'land-water'
  | 'continents'
  | 'oceans'
  | 'population'
  | 'countries'
  | 'interior'
  | 'volcanoes'
  | 'rivers'
  | 'earthquakes'
  | 'dinosaurs'
  | 'age'
  | 'day-night'
  | 'protect'
  | 'thank-you';

export interface SlideStat {
  value: string;
  label: string;
  detail?: string;
}

export interface SlideItem {
  title?: string;
  text: string;
  accent?: string;
}

export interface SlideData {
  id: string;
  index: number;
  label: string;
  kicker: string;
  title: string;
  subtitle?: string;
  presenterLine?: string;
  earthPosition: EarthSide;
  theme: SlideTheme;
  bgColor: string;
  bgGradient: string;
  accentColor: string;
  atmosphereColor: string;
  sunDirection: [number, number, number];
  starOpacity: number;
  earthRotationFocus: { lonDeg: number; latDeg: number };
  earthScale: number;
  visualType: SlideVisualType;
  heroStat?: SlideStat;
  bullets: SlideItem[];
  imagePath?: string;
  imageAlt?: string;
  closingNote?: string;
  isDayNightMode?: boolean;
}

export const GENERATED_IMAGES = {
  interior: '/src/assets/images/earth_interior_cutaway_1798548811129.jpg',
  volcano: '/src/assets/images/volcano_eruption_1798548809971.jpg',
  rivers: '/src/assets/images/rivers_and_lakes_1798548811806.jpg',
  mountains: '/src/assets/images/mountains_geology_1798548811928.jpg',
  dinosaurs: '/src/assets/images/dinosaurs_prehistoric_1798548810447.jpg',
  protect: '/src/assets/images/protect_earth_nature_1798548812731.jpg',
} as const;

export const CONTINENTS_DATA = [
  { name: 'Asia', color: '#E07A38', note: 'Largest & most populated continent', areaShare: '30%' },
  { name: 'Africa', color: '#D4A024', note: 'Rich wildlife & the Sahara Desert', areaShare: '20%' },
  { name: 'North America', color: '#2F9E68', note: 'Home to towering forests & plains', areaShare: '16%' },
  { name: 'South America', color: '#1F8A8C', note: 'Amazon rainforest & Andes mountains', areaShare: '12%' },
  { name: 'Antarctica', color: '#8FB6D9', note: 'Frozen icy continent at the South Pole', areaShare: '9%' },
  { name: 'Europe', color: '#6A7EC7', note: 'Diverse countries & historic cities', areaShare: '7%' },
  { name: 'Australia', color: '#C96A5B', note: 'Smallest continent & island nation', areaShare: '6%' },
] as const;

export const OCEANS_DATA = [
  {
    name: 'Pacific Ocean',
    badge: 'Largest & Deepest',
    detail: 'Covers more area than all land on Earth combined and holds the Mariana Trench.',
    depthPct: 100,
    color: '#0EA5E9',
    highlight: 'largest' as const,
  },
  {
    name: 'Atlantic Ocean',
    badge: 'Second Largest',
    detail: 'Separates the Americas from Europe and Africa.',
    depthPct: 76,
    color: '#2563EB',
    highlight: 'normal' as const,
  },
  {
    name: 'Indian Ocean',
    badge: 'Warmest Ocean',
    detail: 'Lies south of Asia, between Africa and Australia.',
    depthPct: 68,
    color: '#0284C7',
    highlight: 'normal' as const,
  },
  {
    name: 'Southern Ocean',
    badge: 'Surrounds Antarctica',
    detail: 'Cold, windy waters circling the icy southern continent.',
    depthPct: 54,
    color: '#38BDF8',
    highlight: 'normal' as const,
  },
  {
    name: 'Arctic Ocean',
    badge: 'Smallest & Coldest',
    detail: 'Located around the North Pole, largely covered in sea ice.',
    depthPct: 30,
    color: '#7DD3FC',
    highlight: 'smallest' as const,
  },
] as const;

export const EARTH_LAYERS_DATA = [
  {
    id: 'crust',
    name: 'Crust',
    depth: 'Outer Layer',
    color: '#38BDF8',
    description: 'The thin, solid rocky shell where we live, with continents and ocean floors.',
  },
  {
    id: 'mantle',
    name: 'Mantle',
    depth: 'Thickest Layer',
    color: '#EA580C',
    description: 'A deep layer of hot, slowly moving rock beneath the crust.',
  },
  {
    id: 'outer-core',
    name: 'Outer Core',
    depth: 'Liquid Metal',
    color: '#F59E0B',
    description: 'Made of super-hot liquid iron and nickel that creates Earth’s magnetic field.',
  },
  {
    id: 'inner-core',
    name: 'Inner Core',
    depth: 'Solid Center',
    color: '#FEF08A',
    description: 'A glowing, super-hot solid ball of iron and nickel at the center of Earth.',
  },
] as const;

export const SLIDES: SlideData[] = [
  {
    id: 'opening',
    index: 0,
    label: 'Opening',
    kicker: 'CLASS 5 PRESENTATION',
    title: 'OUR AMAZING PLANET EARTH',
    subtitle: 'A fun journey through our world',
    presenterLine: 'Presented by: Harshit Sharma',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#040814',
    bgGradient: 'radial-gradient(circle at 74% 50%, rgba(30, 96, 198, 0.24) 0%, rgba(4, 8, 20, 0) 56%), linear-gradient(135deg, #040814 0%, #071229 55%, #040814 100%)',
    accentColor: '#38BDF8',
    atmosphereColor: '#3BA3FF',
    sunDirection: [5, 3, 4],
    starOpacity: 1,
    earthRotationFocus: { lonDeg: 35, latDeg: 14 },
    earthScale: 1.08,
    visualType: 'opening',
    bullets: [],
  },
  {
    id: 'earth-our-home',
    index: 1,
    label: '1. Earth – Our Home',
    kicker: 'Slide 01 · Our Living World',
    title: 'Earth – Our Home',
    subtitle: 'The third planet from the Sun and the only known world with life.',
    earthPosition: 'left',
    theme: 'light',
    bgColor: '#F3F7FC',
    bgGradient: 'radial-gradient(circle at 24% 52%, rgba(56, 189, 248, 0.16) 0%, rgba(243, 247, 252, 0) 50%), linear-gradient(135deg, #F8FAFE 0%, #EBF2FA 100%)',
    accentColor: '#0284C7',
    atmosphereColor: '#48B5FF',
    sunDirection: [-4, 4, 5],
    starOpacity: 0.08,
    earthRotationFocus: { lonDeg: 78, latDeg: 20 },
    earthScale: 1.02,
    visualType: 'earth-home',
    bullets: [
      {
        title: 'Third Planet from the Sun',
        text: 'Earth sits at just the right distance from the Sun so it is neither too hot nor too cold.',
      },
      {
        title: 'Rich Atmosphere',
        text: 'A blanket of air surrounds our planet, giving us oxygen to breathe and shielding us from harmful rays.',
      },
      {
        title: 'Liquid Water',
        text: 'Oceans, rivers, and rain make Earth look like a sparkling blue marble from space.',
      },
      {
        title: 'Full of Life',
        text: 'Plants, animals, and billions of people share Earth as their one special home.',
      },
    ],
  },
  {
    id: 'land-and-water',
    index: 2,
    label: '2. Land and Water',
    kicker: 'Slide 02 · Blue Planet',
    title: 'Land and Water',
    subtitle: 'Water covers most of Earth’s surface, surrounding seven vast landmasses.',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#051021',
    bgGradient: 'radial-gradient(circle at 76% 48%, rgba(14, 165, 233, 0.25) 0%, rgba(5, 16, 33, 0) 54%), linear-gradient(135deg, #040C1B 0%, #091D38 100%)',
    accentColor: '#38BDF8',
    atmosphereColor: '#2CB7FF',
    sunDirection: [5, 2, 5],
    starOpacity: 0.7,
    earthRotationFocus: { lonDeg: -145, latDeg: 8 },
    earthScale: 1.04,
    visualType: 'land-water',
    heroStat: {
      value: '71% / 29%',
      label: 'Water vs. Land',
    },
    bullets: [
      {
        title: '71% Water',
        text: 'Nearly three-quarters of Earth’s surface is covered by Five Oceans, seas, rivers, and lakes.',
      },
      {
        title: '29% Land',
        text: 'The remaining land rises above sea level to form Seven Continents and countless islands.',
      },
    ],
  },
  {
    id: 'seven-continents',
    index: 3,
    label: '3. Seven Continents',
    kicker: 'Slide 03 · World Geography',
    title: 'Seven Continents',
    subtitle: 'Earth’s great landmasses stretch across every corner of the globe.',
    earthPosition: 'left',
    theme: 'light',
    bgColor: '#F5F7FB',
    bgGradient: 'radial-gradient(circle at 22% 52%, rgba(47, 158, 104, 0.12) 0%, rgba(245, 247, 251, 0) 52%), linear-gradient(135deg, #FAFBFD 0%, #ECF1F8 100%)',
    accentColor: '#0F766E',
    atmosphereColor: '#48A9FF',
    sunDirection: [-5, 3, 4],
    starOpacity: 0.06,
    earthRotationFocus: { lonDeg: 18, latDeg: 22 },
    earthScale: 0.94,
    visualType: 'continents',
    bullets: [
      {
        text: 'Asia, Africa, North America, South America, Antarctica, Europe, and Australia are our Seven Continents.',
      },
      {
        text: 'Hover or click any continent on the map to explore its location and share of Earth’s land.',
      },
    ],
  },
  {
    id: 'five-oceans',
    index: 4,
    label: '4. Five Oceans',
    kicker: 'Slide 04 · Deep Blue Waters',
    title: 'Five Oceans',
    subtitle: 'One connected world ocean divided into five great basins.',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#041225',
    bgGradient: 'radial-gradient(circle at 74% 52%, rgba(2, 132, 199, 0.32) 0%, rgba(4, 18, 37, 0) 58%), linear-gradient(160deg, #031122 0%, #062849 55%, #04152B 100%)',
    accentColor: '#38BDF8',
    atmosphereColor: '#1EB3FF',
    sunDirection: [4, 4, 4],
    starOpacity: 0.45,
    earthRotationFocus: { lonDeg: -162, latDeg: -8 },
    earthScale: 1.04,
    visualType: 'oceans',
    bullets: [
      {
        title: 'Pacific Ocean',
        text: 'The largest and deepest ocean on Earth, spanning from Asia and Australia to the Americas.',
      },
      {
        title: 'Arctic Ocean',
        text: 'The smallest and coldest ocean, resting near the frozen North Pole.',
      },
    ],
  },
  {
    id: 'population',
    index: 5,
    label: '5. Population of Earth',
    kicker: 'Slide 05 · People Around the World',
    title: 'Population of Earth',
    subtitle: 'Every city, town, and village is part of one human family.',
    earthPosition: 'left',
    theme: 'light',
    bgColor: '#F5F7FB',
    bgGradient: 'radial-gradient(circle at 22% 52%, rgba(245, 158, 11, 0.14) 0%, rgba(245, 247, 251, 0) 50%), linear-gradient(135deg, #FBFBFD 0%, #EDF2F9 100%)',
    accentColor: '#D97706',
    atmosphereColor: '#56A9FF',
    sunDirection: [-5, 3, 5],
    starOpacity: 0.06,
    earthRotationFocus: { lonDeg: 88, latDeg: 22 },
    earthScale: 0.98,
    visualType: 'population',
    heroStat: {
      value: '8.3 Billion',
      label: 'People living on Earth',
    },
    bullets: [
      {
        text: 'More than 8.3 Billion people live across Earth’s continents, islands, and nations.',
      },
      {
        text: 'We speak thousands of languages and celebrate wonderful traditions and cultures.',
      },
      {
        text: 'Over half of all people live in bustling cities, while many others live in towns and villages.',
      },
    ],
  },
  {
    id: 'countries',
    index: 6,
    label: '6. How Many Countries?',
    kicker: 'Slide 06 · Nations & Borders',
    title: 'How Many Countries?',
    subtitle: 'Around the world, people organize into nations with unique cultures and laws.',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#060D1D',
    bgGradient: 'radial-gradient(circle at 75% 50%, rgba(16, 185, 129, 0.18) 0%, rgba(6, 13, 29, 0) 52%), linear-gradient(135deg, #050B18 0%, #0C1A33 100%)',
    accentColor: '#F59E0B',
    atmosphereColor: '#3BA3FF',
    sunDirection: [5, 3, 4],
    starOpacity: 0.65,
    earthRotationFocus: { lonDeg: 78, latDeg: 21 },
    earthScale: 0.94,
    visualType: 'countries',
    heroStat: {
      value: '195',
      label: 'Recognized Countries',
    },
    bullets: [
      {
        text: '193 are United Nations member countries, plus 2 observer states.',
      },
      {
        text: 'India is one of these vibrant countries, rich in history, languages, and landscapes.',
      },
      {
        text: 'Every country has its own people, cultures, flags, and governments.',
      },
    ],
  },
  {
    id: 'inside-the-earth',
    index: 7,
    label: '7. Inside the Earth',
    kicker: 'Slide 07 · Deep Below Our Feet',
    title: 'Inside the Earth',
    subtitle: 'Our planet is built like a giant layered sphere.',
    earthPosition: 'left',
    theme: 'dark',
    bgColor: '#070B14',
    bgGradient: 'radial-gradient(circle at 26% 52%, rgba(234, 88, 12, 0.2) 0%, rgba(7, 11, 20, 0) 52%), linear-gradient(135deg, #070B14 0%, #140D0B 100%)',
    accentColor: '#F97316',
    atmosphereColor: '#4BA0FF',
    sunDirection: [-5, 3, 4],
    starOpacity: 0.55,
    earthRotationFocus: { lonDeg: -65, latDeg: 10 },
    earthScale: 0.96,
    visualType: 'interior',
    imagePath: GENERATED_IMAGES.interior,
    imageAlt: 'Scientific cutaway showing Earth’s Crust, Mantle, Outer Core, and Inner Core',
    bullets: [
      { title: 'Crust', text: 'The thin outer rocky layer beneath land and oceans.' },
      { title: 'Mantle', text: 'A thick layer of very hot, slowly moving rock.' },
      { title: 'Outer Core', text: 'Super-hot liquid iron and nickel surrounding the center.' },
      { title: 'Inner Core', text: 'A solid, glowing ball of iron and nickel at the heart of Earth.' },
    ],
  },
  {
    id: 'volcanoes',
    index: 8,
    label: '8. Volcanoes',
    kicker: 'Slide 08 · Earth’s Fiery Energy',
    title: 'Volcanoes',
    subtitle: 'Openings in Earth’s crust where heat and melted rock escape.',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#120806',
    bgGradient: 'radial-gradient(circle at 74% 52%, rgba(249, 115, 22, 0.28) 0%, rgba(18, 8, 6, 0) 56%), linear-gradient(135deg, #0E0605 0%, #240D09 100%)',
    accentColor: '#F97316',
    atmosphereColor: '#FF7B38',
    sunDirection: [5, 1, 3],
    starOpacity: 0.35,
    earthRotationFocus: { lonDeg: 118, latDeg: -5 },
    earthScale: 1.0,
    visualType: 'volcanoes',
    imagePath: GENERATED_IMAGES.volcano,
    imageAlt: 'Dramatic erupting volcano glowing with molten lava and rising ash plume',
    bullets: [
      {
        text: 'Deep underground, melted rock called magma pushes upward through cracks in the crust.',
      },
      {
        text: 'When magma erupts onto Earth’s surface, we call it glowing hot lava.',
      },
      {
        text: 'Volcanoes can build tall mountains, dramatic craters, and brand-new islands.',
      },
      {
        text: 'Over time, volcanic ash breaks down into rich soil that helps plants grow.',
      },
    ],
  },
  {
    id: 'rivers-and-lakes',
    index: 9,
    label: '9. Rivers and Lakes',
    kicker: 'Slide 09 · Freshwater Wonders',
    title: 'Rivers and Lakes',
    subtitle: 'Fresh water carves valleys and supports life across every continent.',
    earthPosition: 'left',
    theme: 'light',
    bgColor: '#F2F8F9',
    bgGradient: 'radial-gradient(circle at 22% 50%, rgba(14, 165, 233, 0.16) 0%, rgba(242, 248, 249, 0) 52%), linear-gradient(135deg, #F6FBFC 0%, #E3F1F4 100%)',
    accentColor: '#0284C7',
    atmosphereColor: '#36C2F0',
    sunDirection: [-4, 5, 4],
    starOpacity: 0.05,
    earthRotationFocus: { lonDeg: 32, latDeg: 16 },
    earthScale: 0.98,
    visualType: 'rivers',
    imagePath: GENERATED_IMAGES.rivers,
    imageAlt: 'Crystal-clear winding turquoise river flowing into a mountain lake',
    bullets: [
      {
        text: 'Rivers often start high in snowy mountains and flow downhill toward lakes and oceans.',
      },
      {
        text: 'Lakes are large bodies of water surrounded on all sides by land.',
      },
      {
        text: 'They provide vital fresh water for drinking, farming, and wildlife habitats.',
      },
      {
        text: 'Moving water slowly shapes valleys, canyons, and fertile river plains over time.',
      },
    ],
  },
  {
    id: 'earthquakes-and-mountains',
    index: 10,
    label: '10. Earthquakes and Mountains',
    kicker: 'Slide 10 · Moving Plates',
    title: 'Earthquakes and Mountains',
    subtitle: 'Earth’s outer shell is broken into giant slowly shifting puzzle pieces.',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#08101C',
    bgGradient: 'radial-gradient(circle at 75% 48%, rgba(148, 163, 184, 0.2) 0%, rgba(8, 16, 28, 0) 52%), linear-gradient(135deg, #070E1A 0%, #162235 100%)',
    accentColor: '#F59E0B',
    atmosphereColor: '#6EB5FF',
    sunDirection: [5, 4, 3],
    starOpacity: 0.5,
    earthRotationFocus: { lonDeg: 85, latDeg: 29 },
    earthScale: 1.0,
    visualType: 'earthquakes',
    imagePath: GENERATED_IMAGES.mountains,
    imageAlt: 'Snow-capped Himalayan mountain range showing dramatic tectonic ridges',
    bullets: [
      {
        text: 'Earth’s crust consists of huge tectonic plates that drift very slowly every year.',
      },
      {
        text: 'When two plates push together, land folds upward to form towering mountain ranges.',
      },
      {
        text: 'When plates slip or grind suddenly past each other, the ground shakes in an earthquake.',
      },
      {
        text: 'The mighty Himalayas grew tall as two massive plates pressed into one another.',
      },
    ],
  },
  {
    id: 'dinosaurs',
    index: 11,
    label: '11. Dinosaurs and Ancient Earth',
    kicker: 'Slide 11 · Mesozoic Era',
    title: 'Dinosaurs and Ancient Earth',
    subtitle: 'Long before humans appeared, giant reptiles ruled a warm, lush world.',
    earthPosition: 'left',
    theme: 'dark',
    bgColor: '#0A130D',
    bgGradient: 'radial-gradient(circle at 24% 52%, rgba(217, 155, 56, 0.2) 0%, rgba(10, 19, 13, 0) 54%), linear-gradient(135deg, #09120C 0%, #1B2418 100%)',
    accentColor: '#EAB308',
    atmosphereColor: '#86B87A',
    sunDirection: [-4, 3, 4],
    starOpacity: 0.4,
    earthRotationFocus: { lonDeg: -95, latDeg: 25 },
    earthScale: 0.98,
    visualType: 'dinosaurs',
    imagePath: GENERATED_IMAGES.dinosaurs,
    imageAlt: 'Prehistoric Mesozoic Era valley with dinosaurs grazing among ferns at dawn',
    bullets: [
      {
        text: 'During the Mesozoic Era, dinosaurs lived on Earth in lush forests and sunny plains.',
      },
      {
        text: 'The first dinosaurs appeared about 230 million years ago.',
      },
      {
        text: 'Most dinosaurs vanished around 66 million years ago after a giant asteroid impact.',
      },
      {
        text: 'Amazingly, modern birds are living descendants of small feathered dinosaurs.',
      },
    ],
  },
  {
    id: 'how-old-is-earth',
    index: 12,
    label: '12. How Old Is Earth?',
    kicker: 'Slide 12 · Deep Time',
    title: 'How Old Is Earth?',
    subtitle: 'Our planet has an incredible story spanning billions of years.',
    earthPosition: 'right',
    theme: 'dark',
    bgColor: '#050814',
    bgGradient: 'radial-gradient(circle at 75% 50%, rgba(245, 158, 11, 0.18) 0%, rgba(5, 8, 20, 0) 52%), linear-gradient(135deg, #040712 0%, #10152B 100%)',
    accentColor: '#FBBF24',
    atmosphereColor: '#5B9EFF',
    sunDirection: [6, 2, 3],
    starOpacity: 0.95,
    earthRotationFocus: { lonDeg: -12, latDeg: 18 },
    earthScale: 1.02,
    visualType: 'age',
    heroStat: {
      value: '4.54 Billion Years',
      label: 'Estimated age of Planet Earth',
    },
    bullets: [
      {
        title: 'Earth Formed',
        text: 'About 4.54 billion years ago from swirling cosmic dust and rock around our young Sun.',
      },
      {
        title: 'First Simple Life',
        text: 'Roughly 3.5 to 3.8 billion years ago, tiny microscopic living things appeared in ancient oceans.',
      },
      {
        title: 'Humans Appeared',
        text: 'Only about 300,000 years ago — just the very last blink of Earth’s long timeline.',
      },
    ],
  },
  {
    id: 'day-night-seasons',
    index: 13,
    label: '13. Day, Night and Seasons',
    kicker: 'Slide 13 · Earth in Motion',
    title: 'Day, Night and Seasons',
    subtitle: 'Watch the sunlight split Earth into glowing day and starry night.',
    earthPosition: 'left',
    theme: 'dark',
    bgColor: '#030816',
    bgGradient: 'radial-gradient(circle at 26% 50%, rgba(251, 191, 36, 0.16) 0%, rgba(3, 8, 22, 0) 48%), linear-gradient(135deg, #030714 0%, #09152E 100%)',
    accentColor: '#FBBF24',
    atmosphereColor: '#48B0FF',
    sunDirection: [8, 1.5, 2],
    starOpacity: 0.92,
    earthRotationFocus: { lonDeg: 12, latDeg: 12 },
    earthScale: 1.08,
    visualType: 'day-night',
    isDayNightMode: true,
    bullets: [
      {
        title: 'Rotation Creates Day and Night',
        text: 'Earth spins around its axis, bringing each side into sunlight and then into shadow.',
      },
      {
        title: '24 Hours',
        text: 'It takes 24 hours for Earth to complete one full spin — that gives us one day and night.',
      },
      {
        title: '365¼ Days',
        text: 'Earth travels around the Sun in 365¼ days, while its tilted axis brings us changing seasons.',
      },
    ],
  },
  {
    id: 'protect-earth',
    index: 14,
    label: '14. How Can We Protect Earth?',
    kicker: 'Slide 14 · Caring for Our Future',
    title: 'How Can We Protect Earth?',
    subtitle: 'Small caring actions every day help keep our home healthy and green.',
    earthPosition: 'right',
    theme: 'light',
    bgColor: '#F1F8F4',
    bgGradient: 'radial-gradient(circle at 76% 50%, rgba(16, 185, 129, 0.18) 0%, rgba(241, 248, 244, 0) 52%), linear-gradient(135deg, #F5FBF7 0%, #E3F3EA 100%)',
    accentColor: '#059669',
    atmosphereColor: '#34D399',
    sunDirection: [4, 4, 5],
    starOpacity: 0.05,
    earthRotationFocus: { lonDeg: 55, latDeg: 15 },
    earthScale: 1.0,
    visualType: 'protect',
    imagePath: GENERATED_IMAGES.protect,
    imageAlt: 'Sunlit lush emerald forest canopy and sprouting sapling',
    bullets: [
      { text: 'Reduce, reuse, and recycle plastic, paper, and glass to cut down on waste.' },
      { text: 'Save water by turning off taps while brushing teeth and fixing drips.' },
      { text: 'Save electricity by switching off lights and fans when leaving a room.' },
      { text: 'Plant trees and protect parks, forests, and wildlife habitats.' },
      { text: 'Keep our surroundings, rivers, and beaches clean instead of littering.' },
    ],
  },
  {
    id: 'thank-you',
    index: 15,
    label: 'Thank You',
    kicker: 'End of Journey',
    title: 'Thank You!',
    subtitle: "Let's keep our planet clean, safe and beautiful.",
    closingNote:
      'Every ocean, mountain, forest, and creature depends on our one extraordinary home. When we stay curious, learn about nature, and take care of our world together, Planet Earth will continue to shine bright for generations to come.',
    earthPosition: 'center',
    theme: 'dark',
    bgColor: '#030712',
    bgGradient: 'radial-gradient(circle at 50% 48%, rgba(34, 130, 224, 0.28) 0%, rgba(3, 7, 18, 0) 58%), linear-gradient(180deg, #030712 0%, #071226 55%, #030712 100%)',
    accentColor: '#38BDF8',
    atmosphereColor: '#40B3FF',
    sunDirection: [5, 3, 5],
    starOpacity: 1,
    earthRotationFocus: { lonDeg: 72, latDeg: 16 },
    earthScale: 1.24,
    visualType: 'thank-you',
    bullets: [],
  },
];

export const TOTAL_SLIDES = SLIDES.length;
