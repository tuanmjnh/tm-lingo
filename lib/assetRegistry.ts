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
  'img-grape': {
    src: '/images/fruit_grape_1796311534696.jpg',
    alt: 'Plump purple grapes illustration',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Grape',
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
  'img-cow': {
    src: '/images/animal_cow.jpg',
    alt: 'Friendly spotted baby cow illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Cow',
  },
  'img-story-sunny-farm': {
    src: '/images/story_sunny_farm.jpg',
    alt: 'Sunny morning meadow farm with kitten, puppy, duckling, and baby cow',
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
  // Extended K-12 Curriculum Covers (6-8, 9-11, 12-14, 15-18)
  'img-cover-food-meals': {
    src: '/images/cover_food_meals_1796388841158.jpg',
    alt: 'Sunny picnic table with sandwich, noodles, berry yogurt, and lemonade',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Yummy Meals',
  },
  'img-cover-hobbies-sports': {
    src: '/images/cover_hobbies_sports_1796388842847.jpg',
    alt: 'Sunny park with bicycle, soccer ball, watercolor easel, and guitar',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Hobbies & Sports',
  },
  'img-cover-space-planets': {
    src: '/images/cover_space_planets_1796388845263.jpg',
    alt: 'Observatory telescope looking up at ringed planets and friendly astronaut',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Space & Planets',
  },
  'img-cover-travel-city': {
    src: '/images/cover_travel_city_1796388845109.jpg',
    alt: 'Sunlit cultural city with arched bridge, museum dome, lanterns, and compass',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Travel & City',
  },
  'img-cover-digital-tech': {
    src: '/images/cover_digital_tech_1796388845830.jpg',
    alt: 'Creative studio with laptop network graph, robotic arm prototype, and security shield',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Digital & AI',
  },
  'img-cover-mindset': {
    src: '/images/k12/cover_mindset_12_14.svg',
    alt: 'Balanced mindfulness lotus emblem representing focus and study habits',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Mindset & Habits',
  },
  'img-cover-climate-economy': {
    src: '/images/cover_climate_economy_1796388845567.jpg',
    alt: 'Sustainable green city with wind turbines, solar rooftops, and clean river',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Green Economy',
  },
  'img-cover-career-debate': {
    src: '/images/k12/cover_career_15_18.svg',
    alt: 'Upward career milestone line graph representing debate and future leadership',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Debate & Careers',
  },
  // Food & Meals (6-8) Concept Illustrations
  'img-food-breakfast': {
    src: '/images/k12/food_breakfast.svg',
    alt: 'Warm breakfast plate with sunny-side egg and toast',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Breakfast',
  },
  'img-food-sandwich': {
    src: '/images/k12/food_sandwich.svg',
    alt: 'Layered fresh vegetable and cheese sandwich',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Sandwich',
  },
  'img-food-noodles': {
    src: '/images/k12/food_noodles.svg',
    alt: 'Steaming noodle bowl with chopsticks and boiled egg',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Noodles',
  },
  'img-food-yogurt': {
    src: '/images/k12/food_yogurt.svg',
    alt: 'Cup of creamy yogurt topped with fresh berries',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Yogurt',
  },
  'img-food-lemonade': {
    src: '/images/k12/food_lemonade.svg',
    alt: 'Chilled glass of yellow lemonade with lemon slice and straw',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Lemonade',
  },
  // Hobbies & Sports (6-8) Concept Illustrations
  'img-hobby-bicycle': {
    src: '/images/k12/hobby_bicycle.svg',
    alt: 'Teal kid-friendly bicycle ready for a park ride',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Bicycle',
  },
  'img-hobby-soccer': {
    src: '/images/k12/hobby_soccer.svg',
    alt: 'Classic black-and-white soccer ball',
    fallbackBg: 'bg-green-50',
    fallbackText: 'Soccer',
  },
  'img-hobby-painting': {
    src: '/images/k12/hobby_painting.svg',
    alt: 'Wooden artist palette with colorful paints',
    fallbackBg: 'bg-fuchsia-50',
    fallbackText: 'Painting',
  },
  'img-hobby-guitar': {
    src: '/images/k12/hobby_guitar.svg',
    alt: 'Warm wooden acoustic guitar',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Guitar',
  },
  'img-hobby-swimming': {
    src: '/images/k12/hobby_swimming.svg',
    alt: 'Swimmer gliding across bright blue water waves',
    fallbackBg: 'bg-cyan-50',
    fallbackText: 'Swimming',
  },
  // Space & Solar System (9-11) Concept Illustrations
  'img-space-planet': {
    src: '/images/k12/space_planet.svg',
    alt: 'Golden ringed planet floating among stars',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Planet',
  },
  'img-space-astronaut': {
    src: '/images/k12/space_astronaut.svg',
    alt: 'Friendly astronaut wearing a bright spacesuit helmet',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Astronaut',
  },
  'img-space-telescope': {
    src: '/images/k12/space_telescope.svg',
    alt: 'Brass astronomy telescope mounted on a tripod',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Telescope',
  },
  'img-space-gravity': {
    src: '/images/k12/space_gravity.svg',
    alt: 'Red apple drawn gently toward Earth illustrating gravity',
    fallbackBg: 'bg-violet-50',
    fallbackText: 'Gravity',
  },
  'img-space-orbit': {
    src: '/images/k12/space_orbit.svg',
    alt: 'Planets moving along curved orbital rings around the sun',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Orbit',
  },
  // Travel & City Discovery (9-11) Concept Illustrations
  'img-travel-museum': {
    src: '/images/k12/travel_museum.svg',
    alt: 'Classic museum facade with tall stone columns',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Museum',
  },
  'img-travel-compass': {
    src: '/images/k12/travel_compass.svg',
    alt: 'Golden directional compass with red north needle',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Compass',
  },
  'img-travel-passport': {
    src: '/images/k12/travel_passport.svg',
    alt: 'Blue travel passport with gold globe emblem',
    fallbackBg: 'bg-blue-50',
    fallbackText: 'Passport',
  },
  'img-travel-bridge': {
    src: '/images/k12/travel_bridge.svg',
    alt: 'Arched bridge spanning across a calm blue river',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Bridge',
  },
  'img-travel-festival': {
    src: '/images/k12/travel_festival.svg',
    alt: 'Glowing colorful festival lanterns strung overhead',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Festival',
  },
  // Digital Tech & AI Literacy (12-14) Concept Illustrations
  'img-tech-algorithm': {
    src: '/images/k12/tech_algorithm.svg',
    alt: 'Structured flowchart diagram representing an algorithm',
    fallbackBg: 'bg-blue-50',
    fallbackText: 'Algorithm',
  },
  'img-tech-cybersecurity': {
    src: '/images/k12/tech_cybersecurity.svg',
    alt: 'Blue digital shield with padlock representing cybersecurity',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Cybersecurity',
  },
  'img-tech-prototype': {
    src: '/images/k12/tech_prototype.svg',
    alt: '3D geometric wireframe cube representing a working prototype',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Prototype',
  },
  'img-tech-automation': {
    src: '/images/k12/tech_automation.svg',
    alt: 'Interlocking precision gears representing automation',
    fallbackBg: 'bg-violet-50',
    fallbackText: 'Automation',
  },
  'img-tech-privacy': {
    src: '/images/k12/tech_privacy.svg',
    alt: 'Protected eye symbol representing digital privacy',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Privacy',
  },
  // Mindset & Study Habits (12-14) Concept Illustrations
  'img-mind-resilience': {
    src: '/images/k12/mind_resilience.svg',
    alt: 'Strong green sprout rising upward representing resilience',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Resilience',
  },
  'img-mind-mindfulness': {
    src: '/images/k12/mind_mindfulness.svg',
    alt: 'Calm circular lotus diagram representing mindfulness',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Mindfulness',
  },
  'img-mind-prioritize': {
    src: '/images/k12/mind_prioritize.svg',
    alt: 'Ranked task bars with top priority star',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Prioritize',
  },
  'img-mind-curiosity': {
    src: '/images/k12/mind_curiosity.svg',
    alt: 'Glowing golden lightbulb with question mark representing curiosity',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Curiosity',
  },
  'img-mind-balance': {
    src: '/images/k12/mind_balance.svg',
    alt: 'Balanced scale representing study and life balance',
    fallbackBg: 'bg-cyan-50',
    fallbackText: 'Balance',
  },
  // Climate & Green Economy (15-18) Concept Illustrations
  'img-clim-renewable': {
    src: '/images/k12/clim_renewable.svg',
    alt: 'Clean white wind turbine generating renewable energy',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Renewable',
  },
  'img-clim-mitigate': {
    src: '/images/k12/clim_mitigate.svg',
    alt: 'Downward emissions reduction graph representing climate mitigation',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Mitigate',
  },
  'img-clim-biodiversity': {
    src: '/images/k12/clim_biodiversity.svg',
    alt: 'Interconnected nature circles representing rich biodiversity',
    fallbackBg: 'bg-green-50',
    fallbackText: 'Biodiversity',
  },
  'img-clim-infrastructure': {
    src: '/images/k12/clim_infrastructure.svg',
    alt: 'Modern eco-friendly skyline representing sustainable infrastructure',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Infrastructure',
  },
  'img-clim-incentive': {
    src: '/images/k12/clim_incentive.svg',
    alt: 'Golden economic coin emblem representing green policy incentives',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Incentive',
  },
  // Critical Debate & Future Careers (15-18) Concept Illustrations
  'img-career-articulate': {
    src: '/images/k12/career_articulate.svg',
    alt: 'Clear speech bubble with sound waves representing articulate speaking',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Articulate',
  },
  'img-career-counterargument': {
    src: '/images/k12/career_counterargument.svg',
    alt: 'Opposing directional arrows representing structured counterargument',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Counterargument',
  },
  'img-career-credibility': {
    src: '/images/k12/career_credibility.svg',
    alt: 'Verified emerald ribbon seal representing source credibility',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Credibility',
  },
  'img-career-entrepreneur': {
    src: '/images/k12/career_entrepreneur.svg',
    alt: 'Launching rocket representing entrepreneurship and innovation',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Entrepreneur',
  },
  'img-career-adaptability': {
    src: '/images/k12/career_adaptability.svg',
    alt: 'Circular renewal arrows representing adaptability in modern careers',
    fallbackBg: 'bg-violet-50',
    fallbackText: 'Adaptability',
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
  if (id === 'lp-food-meals-6-8' || topic.includes('food')) {
    return 'img-cover-food-meals';
  }
  if (id === 'lp-hobbies-sports-6-8' || topic.includes('hobbies') || topic.includes('sport')) {
    return 'img-cover-hobbies-sports';
  }
  if (id === 'lp-space-planets-9-11' || topic.includes('space') || topic.includes('planet')) {
    return 'img-cover-space-planets';
  }
  if (id === 'lp-travel-city-9-11' || topic.includes('travel') || topic.includes('city')) {
    return 'img-cover-travel-city';
  }
  if (id === 'lp-digital-tech-12-14' || topic.includes('digital') || topic.includes('tech')) {
    return 'img-cover-digital-tech';
  }
  if (id === 'lp-health-mindset-12-14' || topic.includes('mindset')) {
    return 'img-cover-mindset';
  }
  if (id === 'lp-climate-economy-15-18' || topic.includes('climate')) {
    return 'img-cover-climate-economy';
  }
  if (id === 'lp-career-debate-15-18' || topic.includes('career') || topic.includes('debate')) {
    return 'img-cover-career-debate';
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
