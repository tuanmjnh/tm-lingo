export interface VisualAssetEntry {
  src: string;
  alt: string;
  fallbackBg: string;
  fallbackText: string;
}

export const ASSET_REGISTRY: Record<string, VisualAssetEntry> = {
  'img-apple': {
    src: '/images/fruit_apple_1795077740271.jpg',
    alt: 'Red apple illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Apple',
  },
  'img-banana': {
    src: '/images/fruit_banana_1795077740387.jpg',
    alt: 'Yellow banana illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Banana',
  },
  'img-orange': {
    src: '/images/fruit_orange_1795077740170.jpg',
    alt: 'Round orange fruit illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Orange',
  },
  'img-story-fruit-market': {
    src: '/images/story_fruit_market_1795077740922.jpg',
    alt: 'Sunny morning fruit market stall illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Fruit Market',
  },
  'img-cat': {
    src: '/images/animal_cat.jpg',
    alt: 'Cute orange tabby kitten illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Cat',
  },
  'img-dog': {
    src: '/images/animal_dog.jpg',
    alt: 'Friendly golden puppy illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Dog',
  },
  'img-duck': {
    src: '/images/animal_duck.jpg',
    alt: 'Cheerful yellow duckling illustration',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Duck',
  },
  'img-story-sunny-farm': {
    src: '/images/story_sunny_farm.jpg',
    alt: 'Sunny morning meadow farm with kitten, puppy, and duckling',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Sunny Farm',
  },
  // Preschool (3-5) curriculum cover illustrations
  'img-preschool-colors': {
    src: '/images/preschool_colors_rainbow_1796224087135.jpg',
    alt: 'Cheerful rainbow garden with colorful flowers and butterflies',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Rainbow Colors',
  },
  'img-preschool-numbers': {
    src: '/images/preschool_numbers_picnic_1796224086463.jpg',
    alt: 'Sunny meadow counting picnic with baskets and forest friends',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Counting 1-5',
  },
  'img-preschool-family': {
    src: '/images/preschool_family_home_1796224088493.jpg',
    alt: 'Warm sunny living room with loving mom, dad, grandma, and baby',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'My Family',
  },
  'img-preschool-body': {
    src: '/images/preschool_body_happy_child_1796224089544.jpg',
    alt: 'Happy preschool child waving and moving in a sunny playroom',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'My Body',
  },
  'img-preschool-weather': {
    src: '/images/preschool_sky_weather_1796224090413.jpg',
    alt: 'Dreamy storybook sky with smiling sun, fluffy cloud, gentle rain, and star',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Sky & Weather',
  },
  'img-preschool-vehicles': {
    src: '/images/preschool_vehicles_town_1796224088934.jpg',
    alt: 'Playful storybook town with red car, yellow bus, blue train, and sailboat',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Things That Go',
  },
  // Unit 3: Rainbow Colors
  'img-color-red': {
    src: '/images/preschool/color_red.svg',
    alt: 'Bright red balloon and strawberry illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Red',
  },
  'img-color-blue': {
    src: '/images/preschool/color_blue.svg',
    alt: 'Friendly blue whale and sky droplets illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Blue',
  },
  'img-color-yellow': {
    src: '/images/preschool/color_yellow.svg',
    alt: 'Cheerful yellow sunflower illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Yellow',
  },
  'img-color-green': {
    src: '/images/preschool/color_green.svg',
    alt: 'Cute green frog on a lily pad illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Green',
  },
  // Unit 4: Counting Fun 1-5
  'img-number-one': {
    src: '/images/preschool/number_one.svg',
    alt: 'Number one with one bright red star',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'One',
  },
  'img-number-two': {
    src: '/images/preschool/number_two.svg',
    alt: 'Number two with two friendly orange stars',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Two',
  },
  'img-number-three': {
    src: '/images/preschool/number_three.svg',
    alt: 'Number three with three sunny yellow stars',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Three',
  },
  'img-number-four': {
    src: '/images/preschool/number_four.svg',
    alt: 'Number four with four fresh green stars',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Four',
  },
  'img-number-five': {
    src: '/images/preschool/number_five.svg',
    alt: 'Number five with five bright sky blue stars',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Five',
  },
  // Unit 5: My Loving Family
  'img-family-mom': {
    src: '/images/preschool/family_mom.svg',
    alt: 'Warm smiling mother portrait illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Mom',
  },
  'img-family-dad': {
    src: '/images/preschool/family_dad.svg',
    alt: 'Cheerful smiling father portrait illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Dad',
  },
  'img-family-baby': {
    src: '/images/preschool/family_baby.svg',
    alt: 'Cute happy baby portrait illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Baby',
  },
  'img-family-grandma': {
    src: '/images/preschool/family_grandma.svg',
    alt: 'Kind smiling grandmother portrait illustration',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Grandma',
  },
  // Unit 6: My Little Body
  'img-body-eyes': {
    src: '/images/preschool/body_eyes.svg',
    alt: 'Bright expressive eyes illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Eyes',
  },
  'img-body-nose': {
    src: '/images/preschool/body_nose.svg',
    alt: 'Cute smiling child nose illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Nose',
  },
  'img-body-hands': {
    src: '/images/preschool/body_hands.svg',
    alt: 'Two cheerful clapping hands illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Hands',
  },
  'img-body-feet': {
    src: '/images/preschool/body_feet.svg',
    alt: 'Playful pair of little shoes and feet illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Feet',
  },
  // Unit 7: Sky & Weather
  'img-weather-sun': {
    src: '/images/preschool/weather_sun.svg',
    alt: 'Happy glowing golden sun illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Sun',
  },
  'img-weather-cloud': {
    src: '/images/preschool/weather_cloud.svg',
    alt: 'Soft fluffy white cloud illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Cloud',
  },
  'img-weather-rain': {
    src: '/images/preschool/weather_rain.svg',
    alt: 'Gentle cloud with sparkling blue raindrops',
    fallbackBg: 'bg-blue-50',
    fallbackText: 'Rain',
  },
  'img-weather-star': {
    src: '/images/preschool/weather_star.svg',
    alt: 'Twinkling golden bedtime star illustration',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Star',
  },
  // Unit 8: Things That Go
  'img-vehicle-car': {
    src: '/images/preschool/vehicle_car.svg',
    alt: 'Friendly red toy car illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Car',
  },
  'img-vehicle-bus': {
    src: '/images/preschool/vehicle_bus.svg',
    alt: 'Cheerful yellow school bus illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Bus',
  },
  'img-vehicle-train': {
    src: '/images/preschool/vehicle_train.svg',
    alt: 'Playful blue steam train illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Train',
  },
  'img-vehicle-boat': {
    src: '/images/preschool/vehicle_boat.svg',
    alt: 'Sailboat floating on calm blue waves',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Boat',
  },
  // K-12 Unit Cover Illustrations
  'img-k12-primary-cover': {
    src: '/images/k12/cover_primary_6_8.svg',
    alt: 'Primary classroom notebook, backpack, and pencil illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'My School',
  },
  'img-k12-science-cover': {
    src: '/images/k12/cover_science_9_11.svg',
    alt: 'Nature water cycle with sun, rain cloud, river, and trees',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Nature & Water Cycle',
  },
  'img-k12-comm-cover': {
    src: '/images/k12/cover_comm_12_14.svg',
    alt: 'Global communication globe and conversation bubbles illustration',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Global Communication',
  },
  'img-k12-academic-cover': {
    src: '/images/k12/cover_academic_15_18.svg',
    alt: 'Academic textbook, graduation cap, and analytical chart illustration',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Academic English',
  },
  // Primary (6-8) Concept Illustrations
  'img-school-notebook': {
    src: '/images/k12/school_notebook.svg',
    alt: 'Spiral classroom notebook and pencil illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Notebook',
  },
  'img-school-library': {
    src: '/images/k12/school_library.svg',
    alt: 'Colorful school library bookshelf illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Library',
  },
  'img-school-classmate': {
    src: '/images/k12/school_classmate.svg',
    alt: 'Two friendly classmates smiling together illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Classmate',
  },
  'img-school-backpack': {
    src: '/images/k12/school_backpack.svg',
    alt: 'Blue school backpack illustration',
    fallbackBg: 'bg-blue-50',
    fallbackText: 'Backpack',
  },
  'img-school-schedule': {
    src: '/images/k12/school_schedule.svg',
    alt: 'Weekly school schedule timetable and clock illustration',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Schedule',
  },
  // Science (9-11) Concept Illustrations
  'img-science-ecosystem': {
    src: '/images/k12/science_ecosystem.svg',
    alt: 'Balanced forest and pond ecosystem illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Ecosystem',
  },
  'img-science-evaporation': {
    src: '/images/k12/science_evaporation.svg',
    alt: 'Sunlight warming water into rising evaporation vapor arrows',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Evaporation',
  },
  'img-science-habitat': {
    src: '/images/k12/science_habitat.svg',
    alt: 'Clean wetland habitat with reeds and water bird',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Habitat',
  },
  'img-science-condensation': {
    src: '/images/k12/science_condensation.svg',
    alt: 'Water vapor cooling into cloud droplets condensation illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Condensation',
  },
  'img-science-photosynthesis': {
    src: '/images/k12/science_photosynthesis.svg',
    alt: 'Green leaf using sunlight and water for photosynthesis releasing oxygen',
    fallbackBg: 'bg-green-50',
    fallbackText: 'Photosynthesis',
  },
  // Communication (12-14) Concept Illustrations
  'img-comm-perspective': {
    src: '/images/k12/comm_perspective.svg',
    alt: 'Multiple viewpoints and clear eye perspective illustration',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Perspective',
  },
  'img-comm-collaborate': {
    src: '/images/k12/comm_collaborate.svg',
    alt: 'Three connected teammates collaborating on a shared idea',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Collaborate',
  },
  'img-comm-sustainable': {
    src: '/images/k12/comm_sustainable.svg',
    alt: 'Green leaf inside a circular sustainability loop',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Sustainable',
  },
  'img-comm-empathy': {
    src: '/images/k12/comm_empathy.svg',
    alt: 'Warm heart representing empathy and caring connection',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Empathy',
  },
  'img-comm-initiative': {
    src: '/images/k12/comm_initiative.svg',
    alt: 'Glowing lightbulb with upward arrow representing initiative',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Initiative',
  },
  // Academic (15-18) Concept Illustrations
  'img-acad-hypothesis': {
    src: '/images/k12/acad_hypothesis.svg',
    alt: 'Science laboratory flask and question mark representing hypothesis',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Hypothesis',
  },
  'img-acad-synthesize': {
    src: '/images/k12/acad_synthesize.svg',
    alt: 'Overlapping Venn circles converging into a unified synthesis point',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Synthesize',
  },
  'img-acad-nuance': {
    src: '/images/k12/acad_nuance.svg',
    alt: 'Light prism refracting subtle spectrum colors representing nuance',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Nuance',
  },
  'img-acad-coherent': {
    src: '/images/k12/acad_coherent.svg',
    alt: 'Numbered logical blocks linked in sequence representing coherence',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Coherent',
  },
  'img-acad-empirical': {
    src: '/images/k12/acad_empirical.svg',
    alt: 'Data bar chart and trendline representing empirical evidence',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Empirical',
  },
};

export function getPackageCoverAssetRef(pkgId: string, topicId?: string): string {
  const id = (pkgId || '').toLowerCase();
  const topic = (topicId || '').toLowerCase();

  if (id === 'lp-farm-a1' || topic.includes('farm')) {
    return 'img-story-sunny-farm';
  }
  if (id === 'lp-fruits-a1' || topic.includes('fruit')) {
    return 'img-story-fruit-market';
  }
  if (id === 'lp-colors-3-5' || topic.includes('color')) {
    return 'img-preschool-colors';
  }
  if (id === 'lp-numbers-3-5' || topic.includes('number') || topic.includes('count')) {
    return 'img-preschool-numbers';
  }
  if (id === 'lp-family-3-5' || topic.includes('family')) {
    return 'img-preschool-family';
  }
  if (id === 'lp-body-3-5' || topic.includes('body')) {
    return 'img-preschool-body';
  }
  if (id === 'lp-weather-3-5' || topic.includes('weather') || topic.includes('sky')) {
    return 'img-preschool-weather';
  }
  if (id === 'lp-vehicles-3-5' || topic.includes('vehicle')) {
    return 'img-preschool-vehicles';
  }
  if (id.includes('primary') || id.includes('6-8') || topic.includes('school')) {
    return 'img-k12-primary-cover';
  }
  if (id.includes('science') || id.includes('9-11') || topic.includes('science')) {
    return 'img-k12-science-cover';
  }
  if (
    id.includes('communication') ||
    id.includes('12-14') ||
    topic.includes('global-citizen')
  ) {
    return 'img-k12-comm-cover';
  }
  if (
    id.includes('academic') ||
    id.includes('15-18') ||
    topic.includes('academic')
  ) {
    return 'img-k12-academic-cover';
  }
  return 'img-apple';
}

export function resolveVisualAsset(assetRef: string): VisualAssetEntry {
  const raw = (assetRef || '').trim();
  let trimmed = raw;
  if (trimmed.startsWith('/src/assets/images/')) {
    trimmed = trimmed.replace('/src/assets/images/', '/images/');
  } else if (trimmed.startsWith('/assets/images/')) {
    trimmed = trimmed.replace('/assets/images/', '/images/');
  } else if (trimmed.startsWith('images/')) {
    trimmed = `/${trimmed}`;
  } else if (trimmed.startsWith('public/images/')) {
    trimmed = trimmed.replace(/^public/, '');
  }

  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return {
      src: trimmed,
      alt: 'Learning illustration',
      fallbackBg: 'bg-sky-50',
      fallbackText: 'Illustration',
    };
  }
  return (
    ASSET_REGISTRY[trimmed] ?? {
      src: '',
      alt: 'Learning illustration',
      fallbackBg: 'bg-slate-100',
      fallbackText: trimmed || 'Illustration',
    }
  );
}
