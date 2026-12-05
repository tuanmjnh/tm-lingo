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
  // Expanded Randomized Concept Pool Assets — Fruits (8 new -> 12 total)
  'img-strawberry': {
    src: '/images/fruit_strawberry_1796399349584.jpg',
    alt: 'Plump bright red strawberry with fresh green leaf crown',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Strawberry',
  },
  'img-watermelon': {
    src: '/images/fruit_watermelon_1796399351030.jpg',
    alt: 'Juicy red watermelon slice with green rind and dark seeds',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Watermelon',
  },
  'img-mango': {
    src: '/images/fruit_mango_1796399350621.jpg',
    alt: 'Ripe golden-orange tropical mango with green leaf',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Mango',
  },
  'img-pineapple': {
    src: '/images/pool/fruit_pineapple.svg',
    alt: 'Cheerful golden pineapple with green leafy crown',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Pineapple',
  },
  'img-peach': {
    src: '/images/pool/fruit_peach.svg',
    alt: 'Soft rosy-orange peach fruit illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Peach',
  },
  'img-pear': {
    src: '/images/pool/fruit_pear.svg',
    alt: 'Crisp green pear illustration with leaf',
    fallbackBg: 'bg-lime-50',
    fallbackText: 'Pear',
  },
  'img-cherry': {
    src: '/images/pool/fruit_cherry.svg',
    alt: 'Pair of bright red cherries on green stems',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Cherry',
  },
  'img-kiwi': {
    src: '/images/pool/fruit_kiwi.svg',
    alt: 'Fresh sliced green kiwi fruit with tiny black seeds',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Kiwi',
  },
  // Expanded Randomized Concept Pool Assets — Animals (8 new -> 12 total)
  'img-rabbit': {
    src: '/images/animal_rabbit_1796399353142.jpg',
    alt: 'Fluffy cream baby rabbit with long ears on sunny meadow grass',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Rabbit',
  },
  'img-elephant': {
    src: '/images/animal_elephant_1796399352204.jpg',
    alt: 'Friendly smiling baby blue-gray elephant with playful trunk',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Elephant',
  },
  'img-lion': {
    src: '/images/animal_lion_1796399352310.jpg',
    alt: 'Cheerful friendly baby lion cub with fluffy golden mane',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Lion',
  },
  'img-pig': {
    src: '/images/pool/animal_pig.svg',
    alt: 'Happy pink piglet illustration',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Pig',
  },
  'img-sheep': {
    src: '/images/pool/animal_sheep.svg',
    alt: 'Fluffy white woolly sheep illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Sheep',
  },
  'img-chicken': {
    src: '/images/pool/animal_chicken.svg',
    alt: 'Cheerful farm chicken illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Chicken',
  },
  'img-horse': {
    src: '/images/pool/animal_horse.svg',
    alt: 'Friendly brown farm horse illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Horse',
  },
  'img-monkey': {
    src: '/images/pool/animal_monkey.svg',
    alt: 'Playful smiling brown monkey illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Monkey',
  },
  // Expanded Colors (6 new -> 10 total)
  'img-color-orange': {
    src: '/images/pool/color_orange.svg',
    alt: 'Bright orange balloon color illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Orange',
  },
  'img-color-purple': {
    src: '/images/pool/color_purple.svg',
    alt: 'Vibrant purple balloon color illustration',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Purple',
  },
  'img-color-pink': {
    src: '/images/pool/color_pink.svg',
    alt: 'Soft pink balloon color illustration',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Pink',
  },
  'img-color-brown': {
    src: '/images/pool/color_brown.svg',
    alt: 'Warm brown balloon color illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Brown',
  },
  'img-color-white': {
    src: '/images/pool/color_white.svg',
    alt: 'Pure white balloon color illustration',
    fallbackBg: 'bg-slate-50',
    fallbackText: 'White',
  },
  'img-color-black': {
    src: '/images/pool/color_black.svg',
    alt: 'Deep black balloon color illustration',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Black',
  },
  // Expanded Numbers (6-10 -> 10 total)
  'img-number-six': {
    src: '/images/pool/number_six.svg',
    alt: 'Number six with six purple stars',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Six',
  },
  'img-number-seven': {
    src: '/images/pool/number_seven.svg',
    alt: 'Number seven with seven cyan stars',
    fallbackBg: 'bg-cyan-50',
    fallbackText: 'Seven',
  },
  'img-number-eight': {
    src: '/images/pool/number_eight.svg',
    alt: 'Number eight with eight pink stars',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Eight',
  },
  'img-number-nine': {
    src: '/images/pool/number_nine.svg',
    alt: 'Number nine with nine indigo stars',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Nine',
  },
  'img-number-ten': {
    src: '/images/pool/number_ten.svg',
    alt: 'Number ten with ten emerald stars',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Ten',
  },
  // Expanded Family (4 new -> 8 total)
  'img-family-grandpa': {
    src: '/images/pool/family_grandpa.svg',
    alt: 'Kind smiling grandfather portrait illustration',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Grandpa',
  },
  'img-family-sister': {
    src: '/images/pool/family_sister.svg',
    alt: 'Cheerful smiling sister portrait illustration',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Sister',
  },
  'img-family-brother': {
    src: '/images/pool/family_brother.svg',
    alt: 'Playful smiling brother portrait illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Brother',
  },
  'img-family-aunt': {
    src: '/images/pool/family_aunt.svg',
    alt: 'Warm smiling aunt portrait illustration',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Aunt',
  },
  // Expanded Body (4 new -> 8 total)
  'img-body-ears': {
    src: '/images/pool/body_ears.svg',
    alt: 'Two listening ears with sound waves illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Ears',
  },
  'img-body-mouth': {
    src: '/images/pool/body_mouth.svg',
    alt: 'Big happy smiling mouth illustration',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Mouth',
  },
  'img-body-hair': {
    src: '/images/pool/body_hair.svg',
    alt: 'Happy child with neat brown hair illustration',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Hair',
  },
  'img-body-knees': {
    src: '/images/pool/body_knees.svg',
    alt: 'Pair of child knees highlighted illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Knees',
  },
  // Expanded Weather (4 new -> 8 total)
  'img-weather-moon': {
    src: '/images/pool/weather_moon.svg',
    alt: 'Glowing golden crescent moon in night sky',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Moon',
  },
  'img-weather-rainbow': {
    src: '/images/pool/weather_rainbow.svg',
    alt: 'Colorful rainbow arching between two soft clouds',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Rainbow',
  },
  'img-weather-wind': {
    src: '/images/pool/weather_wind.svg',
    alt: 'Swirling cool blue wind breeze with a floating leaf',
    fallbackBg: 'bg-cyan-50',
    fallbackText: 'Wind',
  },
  'img-weather-snow': {
    src: '/images/pool/weather_snow.svg',
    alt: 'Sparkling crisp winter snowflake illustration',
    fallbackBg: 'bg-blue-50',
    fallbackText: 'Snow',
  },
  // Expanded Vehicles (4 new -> 8 total)
  'img-vehicle-airplane': {
    src: '/images/pool/vehicle_airplane.svg',
    alt: 'Friendly blue and white airplane flying in the sky',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Airplane',
  },
  'img-vehicle-bicycle': {
    src: '/images/pool/vehicle_bicycle.svg',
    alt: 'Bright green two-wheel bicycle illustration',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Bicycle',
  },
  'img-vehicle-truck': {
    src: '/images/pool/vehicle_truck.svg',
    alt: 'Sturdy orange cargo truck illustration',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Truck',
  },
  'img-vehicle-helicopter': {
    src: '/images/pool/vehicle_helicopter.svg',
    alt: 'Indigo spinning helicopter illustration',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Helicopter',
  },
  // Expanded K-12 School (6-8)
  'img-school-pencil': {
    src: '/images/pool/school_pencil.svg',
    alt: 'Sharpened yellow wooden pencil with pink eraser',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Pencil',
  },
  'img-school-eraser': {
    src: '/images/pool/school_eraser.svg',
    alt: 'Pink and blue classroom rubber eraser',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Eraser',
  },
  'img-school-teacher': {
    src: '/images/pool/school_teacher.svg',
    alt: 'Friendly teacher beside a classroom chalkboard',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Teacher',
  },
  'img-school-playground': {
    src: '/images/pool/school_playground.svg',
    alt: 'Sunny school playground swing set on green grass',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Playground',
  },
  // Expanded K-12 Food (6-8)
  'img-food-pizza': {
    src: '/images/pool/food_pizza.svg',
    alt: 'Warm triangular slice of cheesy pizza',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Pizza',
  },
  'img-food-soup': {
    src: '/images/pool/food_soup.svg',
    alt: 'Steaming warm bowl of vegetable soup',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Soup',
  },
  'img-food-salad': {
    src: '/images/pool/food_salad.svg',
    alt: 'Crisp bowl of fresh green garden salad',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Salad',
  },
  'img-food-milk': {
    src: '/images/pool/food_milk.svg',
    alt: 'Fresh blue and white milk carton',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Milk',
  },
  // Expanded K-12 Hobbies (6-8)
  'img-hobby-basketball': {
    src: '/images/pool/hobby_basketball.svg',
    alt: 'Classic orange striped basketball',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Basketball',
  },
  'img-hobby-chess': {
    src: '/images/pool/hobby_chess.svg',
    alt: 'Knight chess piece illustration',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Chess',
  },
  'img-hobby-dancing': {
    src: '/images/pool/hobby_dancing.svg',
    alt: 'Joyful dancer moving to upbeat music',
    fallbackBg: 'bg-pink-50',
    fallbackText: 'Dancing',
  },
  'img-hobby-reading': {
    src: '/images/pool/hobby_reading.svg',
    alt: 'Open storybook ready for reading',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Reading',
  },
  // Expanded K-12 Science (9-11)
  'img-science-precipitation': {
    src: '/images/pool/science_precipitation.svg',
    alt: 'Rain cloud releasing water droplets representing precipitation',
    fallbackBg: 'bg-blue-50',
    fallbackText: 'Precipitation',
  },
  'img-science-erosion': {
    src: '/images/pool/science_erosion.svg',
    alt: 'Flowing river shaping hillside rocks representing erosion',
    fallbackBg: 'bg-amber-50',
    fallbackText: 'Erosion',
  },
  'img-science-pollination': {
    src: '/images/pool/science_pollination.svg',
    alt: 'Busy bee visiting a blooming flower representing pollination',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Pollination',
  },
  // Expanded K-12 Space (9-11)
  'img-space-comet': {
    src: '/images/pool/space_comet.svg',
    alt: 'Glowing icy comet with bright tail across space',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Comet',
  },
  'img-space-galaxy': {
    src: '/images/pool/space_galaxy.svg',
    alt: 'Swirling spiral galaxy shining in deep space',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Galaxy',
  },
  'img-space-satellite': {
    src: '/images/pool/space_satellite.svg',
    alt: 'Orbiting space satellite with solar panels',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Satellite',
  },
  // Expanded K-12 Travel (9-11)
  'img-travel-itinerary': {
    src: '/images/pool/travel_itinerary.svg',
    alt: 'Travel checklist clipboard representing an itinerary',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Itinerary',
  },
  'img-travel-landmark': {
    src: '/images/pool/travel_landmark.svg',
    alt: 'Iconic towering city landmark silhouette',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Landmark',
  },
  'img-travel-souvenir': {
    src: '/images/pool/travel_souvenir.svg',
    alt: 'Wrapped souvenir gift box with golden ribbon',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Souvenir',
  },
  // Expanded K-12 Communication (12-14)
  'img-comm-negotiate': {
    src: '/images/pool/comm_negotiate.svg',
    alt: 'Two speech bubbles exchanging constructive ideas',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Negotiate',
  },
  'img-comm-compromise': {
    src: '/images/pool/comm_compromise.svg',
    alt: 'Two overlapping circles meeting in balanced common ground',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Compromise',
  },
  'img-comm-diplomacy': {
    src: '/images/pool/comm_diplomacy.svg',
    alt: 'Global communication sphere representing diplomacy',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Diplomacy',
  },
  // Expanded K-12 Digital Tech (12-14)
  'img-tech-encryption': {
    src: '/images/pool/tech_encryption.svg',
    alt: 'Locked cyan security padlock representing encryption',
    fallbackBg: 'bg-cyan-50',
    fallbackText: 'Encryption',
  },
  'img-tech-dataset': {
    src: '/images/pool/tech_dataset.svg',
    alt: 'Structured database cylinder representing a dataset',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Dataset',
  },
  'img-tech-bandwidth': {
    src: '/images/pool/tech_bandwidth.svg',
    alt: 'High-speed network gauge representing bandwidth',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Bandwidth',
  },
  // Expanded K-12 Mindset (12-14)
  'img-mind-discipline': {
    src: '/images/pool/mind_discipline.svg',
    alt: 'Crisp green checkmark badge representing daily discipline',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Discipline',
  },
  'img-mind-gratitude': {
    src: '/images/pool/mind_gratitude.svg',
    alt: 'Warm rose heart representing gratitude',
    fallbackBg: 'bg-rose-50',
    fallbackText: 'Gratitude',
  },
  'img-mind-focus': {
    src: '/images/pool/mind_focus.svg',
    alt: 'Concentric target rings representing deep focus',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Focus',
  },
  // Expanded K-12 Academic (15-18)
  'img-acad-corroborate': {
    src: '/images/pool/acad_corroborate.svg',
    alt: 'Two verified documents linked by a confirmation seal',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Corroborate',
  },
  'img-acad-paradigm': {
    src: '/images/pool/acad_paradigm.svg',
    alt: 'Conceptual diamond framework representing a paradigm',
    fallbackBg: 'bg-purple-50',
    fallbackText: 'Paradigm',
  },
  'img-acad-methodology': {
    src: '/images/pool/acad_methodology.svg',
    alt: 'Sequential three-step research blocks representing methodology',
    fallbackBg: 'bg-sky-50',
    fallbackText: 'Methodology',
  },
  // Expanded K-12 Climate (15-18)
  'img-clim-decarbonize': {
    src: '/images/pool/clim_decarbonize.svg',
    alt: 'Fresh green leaf representing clean decarbonization',
    fallbackBg: 'bg-emerald-50',
    fallbackText: 'Decarbonize',
  },
  'img-clim-circular': {
    src: '/images/pool/clim_circular.svg',
    alt: 'Continuous recycling loop representing circular economy',
    fallbackBg: 'bg-teal-50',
    fallbackText: 'Circular',
  },
  'img-clim-subsidy': {
    src: '/images/pool/clim_subsidy.svg',
    alt: 'Golden economic support coin representing policy subsidy',
    fallbackBg: 'bg-yellow-50',
    fallbackText: 'Subsidy',
  },
  // Expanded K-12 Career & Debate (15-18)
  'img-career-consensus': {
    src: '/images/pool/career_consensus.svg',
    alt: 'Three connected perspectives forming shared consensus',
    fallbackBg: 'bg-indigo-50',
    fallbackText: 'Consensus',
  },
  'img-career-pragmatic': {
    src: '/images/pool/career_pragmatic.svg',
    alt: 'Step-by-step practical progress bars representing pragmatic thinking',
    fallbackBg: 'bg-slate-100',
    fallbackText: 'Pragmatic',
  },
  'img-career-mentorship': {
    src: '/images/pool/career_mentorship.svg',
    alt: 'Experienced mentor guiding a younger learner',
    fallbackBg: 'bg-orange-50',
    fallbackText: 'Mentorship',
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
