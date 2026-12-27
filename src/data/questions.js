/**
 * BrainPlay Hub — 5-Subject Kid-Friendly Question Bank
 * Subjects: Math, GK, Science, English, Hindi
 * Levels: basic (Age 5-7), junior (Age 8-10), smart (Age 11-13)
 */
export const SUBJECTS = [
  { id: 'math', label: 'Math', hindi: 'गणित', emoji: '🔢', color: '#4361EE', bg: '#E8EDFF' },
  { id: 'gk', label: 'GK', hindi: 'सामान्य ज्ञान', emoji: '🌍', color: '#06A77D', bg: '#E3FBF3' },
  { id: 'science', label: 'Science', hindi: 'विज्ञान', emoji: '🔬', color: '#FF6B35', bg: '#FFF0E8' },
  { id: 'english', label: 'English', hindi: 'अंग्रेज़ी', emoji: '📖', color: '#8338EC', bg: '#F2E8FF' },
  { id: 'hindi', label: 'Hindi', hindi: 'हिंदी', emoji: '🪔', color: '#E63946', bg: '#FFE8EA' },
];

export const LEVELS = [
  { id: 'basic', label: 'Kids (5–7 yrs)', short: 'Easy', emoji: '🌱' },
  { id: 'junior', label: 'Junior (8–10 yrs)', short: 'Medium', emoji: '⭐' },
  { id: 'smart', label: 'Smart (11–13 yrs)', short: 'Pro', emoji: '🚀' },
];

export const QUESTIONS = [
  // ===================== MATH — BASIC =====================
  { subject: 'math', level: 'basic', q: '5 + 3 = ?', options: ['6', '7', '8', '9'], answer: 2, hint: 'Start at 5 and count 3 forward!' },
  { subject: 'math', level: 'basic', q: '10 - 4 = ?', options: ['4', '5', '6', '7'], answer: 2, hint: 'Hold up 10 fingers and fold 4.' },
  { subject: 'math', level: 'basic', q: '2 + 2 + 2 = ?', options: ['4', '6', '8', '5'], answer: 1, hint: '3 pairs of 2.' },
  { subject: 'math', level: 'basic', q: 'How many sides does a triangle have?', options: ['2', '3', '4', '5'], answer: 1, hint: 'Tri means three!' },
  { subject: 'math', level: 'basic', q: 'Which number comes after 19?', options: ['18', '20', '21', '10'], answer: 1, hint: 'Count: 18, 19, __' },
  { subject: 'math', level: 'basic', q: '4 × 2 = ?', options: ['6', '8', '10', '4'], answer: 1, hint: 'Double of 4!' },
  { subject: 'math', level: 'basic', q: 'Which shape looks like a ball?', options: ['Square', 'Circle / Sphere', 'Triangle', 'Rectangle'], answer: 1, hint: 'It is completely round.' },
  { subject: 'math', level: 'basic', q: '9 - 6 = ?', options: ['2', '3', '4', '5'], answer: 1, hint: '6 + __ = 9?' },
  { subject: 'math', level: 'basic', q: 'Which is the biggest number?', options: ['14', '9', '27', '19'], answer: 2, hint: 'Check the tens digit first!' },
  { subject: 'math', level: 'basic', q: '7 + 5 = ?', options: ['11', '12', '13', '14'], answer: 1, hint: '7 + 3 is 10, plus 2 more.' },

  // ===================== MATH — JUNIOR =====================
  { subject: 'math', level: 'junior', q: '8 × 7 = ?', options: ['54', '56', '64', '48'], answer: 1, hint: '8 × 6 = 48, add 8 more.' },
  { subject: 'math', level: 'junior', q: '45 ÷ 5 = ?', options: ['7', '8', '9', '10'], answer: 2, hint: '5 × __ = 45?' },
  { subject: 'math', level: 'junior', q: 'How many minutes are in 1 hour?', options: ['30', '50', '60', '100'], answer: 2, hint: 'One full round of the minute hand.' },
  { subject: 'math', level: 'junior', q: '100 - 37 = ?', options: ['63', '73', '67', '53'], answer: 0, hint: '100 - 30 = 70, then minus 7.' },
  { subject: 'math', level: 'junior', q: 'What is half of 80?', options: ['30', '40', '45', '20'], answer: 1, hint: 'Divide 80 by 2.' },
  { subject: 'math', level: 'junior', q: 'Perimeter of a square with side 5 cm?', options: ['15 cm', '20 cm', '25 cm', '10 cm'], answer: 1, hint: '4 equal sides × 5 cm.' },
  { subject: 'math', level: 'junior', q: '12 × 6 = ?', options: ['62', '68', '72', '76'], answer: 2, hint: '10×6 + 2×6.' },
  { subject: 'math', level: 'junior', q: '₹50 + ₹25 + ₹25 = ?', options: ['₹90', '₹100', '₹110', '₹95'], answer: 1, hint: '25 + 25 = 50.' },
  { subject: 'math', level: 'junior', q: 'How many corners does a cube have?', options: ['4', '6', '8', '12'], answer: 2, hint: '4 on top, 4 on bottom.' },
  { subject: 'math', level: 'junior', q: 'Which fraction is equal to half?', options: ['1/3', '2/4', '2/5', '3/8'], answer: 1, hint: '2 out of 4 equal parts.' },

  // ===================== MATH — SMART =====================
  { subject: 'math', level: 'smart', q: 'What is the square root of 144?', options: ['10', '11', '12', '14'], answer: 2, hint: 'Which number multiplied by itself gives 144?' },
  { subject: 'math', level: 'smart', q: '25% of 200 = ?', options: ['25', '40', '50', '75'], answer: 2, hint: '25% is one-fourth (÷ 4).' },
  { subject: 'math', level: 'smart', q: 'Sum of angles in a triangle?', options: ['90°', '120°', '180°', '360°'], answer: 2, hint: 'Half of a full circle (360°).' },
  { subject: 'math', level: 'smart', q: 'If 3x = 27, what is x?', options: ['7', '8', '9', '12'], answer: 2, hint: 'Divide 27 by 3.' },
  { subject: 'math', level: 'smart', q: 'Area of rectangle 9 cm × 7 cm?', options: ['32 cm²', '54 cm²', '63 cm²', '72 cm²'], answer: 2, hint: 'Length × Breadth.' },
  { subject: 'math', level: 'smart', q: 'Which of these is a prime number?', options: ['9', '15', '17', '21'], answer: 2, hint: 'Only divisible by 1 and itself.' },
  { subject: 'math', level: 'smart', q: '15 × 12 = ?', options: ['160', '170', '180', '190'], answer: 2, hint: '15 × 10 + 15 × 2.' },
  { subject: 'math', level: 'smart', q: 'LCM of 4 and 6 is?', options: ['8', '10', '12', '24'], answer: 2, hint: 'Smallest number in both tables.' },
  { subject: 'math', level: 'smart', q: 'How many sides does a hexagon have?', options: ['5', '6', '7', '8'], answer: 1, hint: 'Just like a honeycomb cell!' },
  { subject: 'math', level: 'smart', q: '2³ + 3² = ?', options: ['15', '16', '17', '18'], answer: 2, hint: '8 + 9.' },

  // ===================== GK — BASIC =====================
  { subject: 'gk', level: 'basic', q: 'What is the capital of India?', options: ['Mumbai', 'New Delhi', 'Kolkata', 'Chennai'], answer: 1, hint: 'Where India Gate is located!' },
  { subject: 'gk', level: 'basic', q: 'Which animal is called the King of the Jungle?', options: ['Elephant', 'Tiger', 'Lion', 'Monkey'], answer: 2, hint: 'It has a big furry mane.' },
  { subject: 'gk', level: 'basic', q: 'How many colours are in a rainbow?', options: ['5', '6', '7', '8'], answer: 2, hint: 'VIBGYOR!' },
  { subject: 'gk', level: 'basic', q: 'Which is the national bird of India?', options: ['Parrot', 'Peacock', 'Sparrow', 'Eagle'], answer: 1, hint: 'It dances in the rain!' },
  { subject: 'gk', level: 'basic', q: 'How many days are there in a week?', options: ['5', '6', '7', '8'], answer: 2, hint: 'Sunday to Saturday.' },
  { subject: 'gk', level: 'basic', q: 'Which festival is called the Festival of Lights?', options: ['Holi', 'Diwali', 'Eid', 'Baisakhi'], answer: 1, hint: 'We light diyas on this day.' },
  { subject: 'gk', level: 'basic', q: 'Which colour is at the top of the Indian flag?', options: ['Green', 'White', 'Saffron (Orange)', 'Blue'], answer: 2, hint: 'Tiranga: Saffron, White, Green.' },
  { subject: 'gk', level: 'basic', q: 'Which animal gives us wool?', options: ['Dog', 'Sheep', 'Cat', 'Horse'], answer: 1, hint: 'Baa baa black __!' },
  { subject: 'gk', level: 'basic', q: 'Which is the largest land animal?', options: ['Giraffe', 'Elephant', 'Lion', 'Horse'], answer: 1, hint: 'It has a long trunk.' },
  { subject: 'gk', level: 'basic', q: 'How many months are in a year?', options: ['10', '11', '12', '14'], answer: 2, hint: 'January to December.' },

  // ===================== GK — JUNIOR =====================
  { subject: 'gk', level: 'junior', q: 'Which planet is known as the Red Planet?', options: ['Earth', 'Mars', 'Venus', 'Jupiter'], answer: 1, hint: 'Fourth planet from the Sun.' },
  { subject: 'gk', level: 'junior', q: 'What is the national animal of India?', options: ['Lion', 'Elephant', 'Royal Bengal Tiger', 'Deer'], answer: 2, hint: 'It has orange fur and black stripes.' },
  { subject: 'gk', level: 'junior', q: 'How many continents are on Earth?', options: ['5', '6', '7', '8'], answer: 2, hint: 'Asia, Africa, Europe, etc.' },
  { subject: 'gk', level: 'junior', q: 'Which city is called the Pink City of India?', options: ['Udaipur', 'Jaipur', 'Jodhpur', 'Agra'], answer: 1, hint: 'Capital of Rajasthan!' },
  { subject: 'gk', level: 'junior', q: 'Who is known as the Father of the Nation in India?', options: ['Nehru', 'Bhagat Singh', 'Mahatma Gandhi', 'Subhash Bose'], answer: 2, hint: 'We call him Bapu.' },
  { subject: 'gk', level: 'junior', q: 'Which is the smallest continent?', options: ['Europe', 'Australia', 'Asia', 'Africa'], answer: 1, hint: 'Home to kangaroos!' },
  { subject: 'gk', level: 'junior', q: 'Which Indian monument is in Agra?', options: ['Red Fort', 'Taj Mahal', 'Hawa Mahal', 'Charminar'], answer: 1, hint: 'Made of white marble.' },
  { subject: 'gk', level: 'junior', q: 'How many players are in a cricket team on the field?', options: ['9', '10', '11', '12'], answer: 2, hint: 'One more than 10.' },
  { subject: 'gk', level: 'junior', q: 'Which is the longest river in India?', options: ['Yamuna', 'Ganga', 'Kaveri', 'Narmada'], answer: 1, hint: 'Flows through Haridwar and Varanasi.' },
  { subject: 'gk', level: 'junior', q: 'Who wrote India’s national anthem?', options: ['Premchand', 'Rabindranath Tagore', 'Sarojini Naidu', 'Bankim Chandra'], answer: 1, hint: 'Jana Gana Mana author.' },

  // ===================== GK — SMART =====================
  { subject: 'gk', level: 'smart', q: 'Which is the largest planet in our solar system?', options: ['Saturn', 'Jupiter', 'Neptune', 'Earth'], answer: 1, hint: 'It has the Great Red Spot.' },
  { subject: 'gk', level: 'smart', q: 'What is the capital of Japan?', options: ['Beijing', 'Seoul', 'Tokyo', 'Bangkok'], answer: 2, hint: 'Land of the Rising Sun.' },
  { subject: 'gk', level: 'smart', q: 'Which is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3, hint: 'Covers about one-third of Earth!' },
  { subject: 'gk', level: 'smart', q: 'In which year did India get independence?', options: ['1945', '1947', '1950', '1952'], answer: 1, hint: '15 August __.' },
  { subject: 'gk', level: 'smart', q: 'Who is known as the Missile Man of India?', options: ['Homi Bhabha', 'Vikram Sarabhai', 'Dr. A.P.J. Abdul Kalam', 'C.V. Raman'], answer: 2, hint: 'Former President of India.' },
  { subject: 'gk', level: 'smart', q: 'Which is the highest mountain peak in the world?', options: ['K2', 'Mount Everest', 'Kanchenjunga', 'Nanda Devi'], answer: 1, hint: 'Located in the Himalayas.' },
  { subject: 'gk', level: 'smart', q: 'What is the currency of the United Kingdom?', options: ['Dollar', 'Euro', 'Pound Sterling', 'Yen'], answer: 2, hint: 'Symbol is £.' },
  { subject: 'gk', level: 'smart', q: 'Which state is known as the Spice Garden of India?', options: ['Assam', 'Kerala', 'Punjab', 'Gujarat'], answer: 1, hint: 'Famous for backwaters and coconuts.' },
  { subject: 'gk', level: 'smart', q: 'How many spokes are in the Ashoka Chakra?', options: ['12', '18', '24', '32'], answer: 2, hint: 'Same as hours in a day!' },
  { subject: 'gk', level: 'smart', q: 'Which country gifted the Statue of Liberty to the USA?', options: ['UK', 'France', 'Germany', 'Italy'], answer: 1, hint: 'Country whose capital is Paris.' },

  // ===================== SCIENCE — BASIC =====================
  { subject: 'science', level: 'basic', q: 'What do plants need to grow?', options: ['Ice cream', 'Sunlight & water', 'Toys', 'Darkness'], answer: 1, hint: 'From the sky and the rain!' },
  { subject: 'science', level: 'basic', q: 'Which part of our body helps us see?', options: ['Ears', 'Nose', 'Eyes', 'Hands'], answer: 2, hint: 'We have two of them.' },
  { subject: 'science', level: 'basic', q: 'Where does the Sun rise?', options: ['West', 'East', 'North', 'South'], answer: 1, hint: 'Opposite of West.' },
  { subject: 'science', level: 'basic', q: 'Which animal lives in water?', options: ['Cat', 'Fish', 'Cow', 'Dog'], answer: 1, hint: 'It swims using fins.' },
  { subject: 'science', level: 'basic', q: 'What do we breathe in to stay alive?', options: ['Smoke', 'Air (Oxygen)', 'Sand', 'Water'], answer: 1, hint: 'It is all around us.' },
  { subject: 'science', level: 'basic', q: 'What freezes into ice?', options: ['Water', 'Paper', 'Wood', 'Stone'], answer: 0, hint: 'You drink it every day.' },
  { subject: 'science', level: 'basic', q: 'How many senses do humans have?', options: ['3', '4', '5', '6'], answer: 2, hint: 'See, hear, smell, taste, touch.' },
  { subject: 'science', level: 'basic', q: 'Which star gives us light in the day?', options: ['Moon', 'Sun', 'Mars', 'Cloud'], answer: 1, hint: 'Very bright and warm!' },
  { subject: 'science', level: 'basic', q: 'What is the colour of a healthy plant leaf?', options: ['Blue', 'Green', 'Pink', 'Black'], answer: 1, hint: 'Same as grass.' },
  { subject: 'science', level: 'basic', q: 'Which food keeps our bones strong?', options: ['Candy', 'Milk', 'Soda', 'Chips'], answer: 1, hint: 'Rich in calcium!' },

  // ===================== SCIENCE — JUNIOR =====================
  { subject: 'science', level: 'junior', q: 'What process do plants use to make food?', options: ['Melting', 'Photosynthesis', 'Boiling', 'Sleeping'], answer: 1, hint: 'Uses sunlight, water & CO₂.' },
  { subject: 'science', level: 'junior', q: 'Which organ pumps blood around our body?', options: ['Lungs', 'Brain', 'Heart', 'Stomach'], answer: 2, hint: 'It beats lub-dub!' },
  { subject: 'science', level: 'junior', q: 'At what temperature does water boil?', options: ['50°C', '80°C', '100°C', '120°C'], answer: 2, hint: 'Nice round century.' },
  { subject: 'science', level: 'junior', q: 'Which gas do plants take in from the air?', options: ['Oxygen', 'Carbon Dioxide', 'Helium', 'Neon'], answer: 1, hint: 'We breathe it out.' },
  { subject: 'science', level: 'junior', q: 'Which force pulls objects toward Earth?', options: ['Magnetism', 'Gravity', 'Wind', 'Light'], answer: 1, hint: 'Made Newton think about apples!' },
  { subject: 'science', level: 'junior', q: 'How many bones does an adult human have?', options: ['106', '156', '206', '306'], answer: 2, hint: 'Just over two hundred.' },
  { subject: 'science', level: 'junior', q: 'Which planet is closest to the Sun?', options: ['Venus', 'Mercury', 'Earth', 'Mars'], answer: 1, hint: 'Smallest and fastest planet.' },
  { subject: 'science', level: 'junior', q: 'What are the 3 states of matter?', options: ['Hot, Cold, Warm', 'Solid, Liquid, Gas', 'Big, Small, Tiny', 'Land, Air, Sky'], answer: 1, hint: 'Ice, Water, Steam!' },
  { subject: 'science', level: 'junior', q: 'Which metal does a magnet attract?', options: ['Plastic', 'Wood', 'Iron', 'Glass'], answer: 2, hint: 'Used to make nails.' },
  { subject: 'science', level: 'junior', q: 'Which vitamin do we get from sunlight?', options: ['Vitamin A', 'Vitamin B', 'Vitamin C', 'Vitamin D'], answer: 3, hint: 'Helps build strong bones.' },

  // ===================== SCIENCE — SMART =====================
  { subject: 'science', level: 'smart', q: 'What is the chemical symbol for Water?', options: ['O₂', 'CO₂', 'H₂O', 'NaCl'], answer: 2, hint: '2 Hydrogen + 1 Oxygen.' },
  { subject: 'science', level: 'smart', q: 'Which part of the cell is called the powerhouse?', options: ['Nucleus', 'Mitochondria', 'Cell wall', 'Ribosome'], answer: 1, hint: 'Makes energy (ATP).' },
  { subject: 'science', level: 'smart', q: 'What is the chemical symbol for Gold?', options: ['Gd', 'Go', 'Au', 'Ag'], answer: 2, hint: 'Comes from Latin “Aurum”.' },
  { subject: 'science', level: 'smart', q: 'Which gas is most abundant in Earth’s atmosphere?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], answer: 1, hint: 'About 78% of air.' },
  { subject: 'science', level: 'smart', q: 'Which blood cells fight infections?', options: ['Red blood cells', 'White blood cells', 'Platelets', 'Plasma'], answer: 1, hint: 'Body’s soldiers!' },
  { subject: 'science', level: 'smart', q: 'Speed of light travels fastest in?', options: ['Water', 'Glass', 'Vacuum', 'Wood'], answer: 2, hint: 'Empty space with no air.' },
  { subject: 'science', level: 'smart', q: 'Which instrument measures temperature?', options: ['Barometer', 'Thermometer', 'Compass', 'Microscope'], answer: 1, hint: 'Used when you have fever.' },
  { subject: 'science', level: 'smart', q: 'What is the hardest natural substance on Earth?', options: ['Iron', 'Gold', 'Diamond', 'Quartz'], answer: 2, hint: 'Used in rings and cutting tools.' },
  { subject: 'science', level: 'smart', q: 'Earth rotates on its axis once every?', options: ['12 hours', '24 hours', '30 days', '365 days'], answer: 1, hint: 'Causes day and night!' },
  { subject: 'science', level: 'smart', q: 'Which lens is used to magnify tiny objects?', options: ['Convex lens', 'Flat glass', 'Mirror only', 'Wooden lens'], answer: 0, hint: 'Thicker in the middle.' },

  // ===================== ENGLISH — BASIC =====================
  { subject: 'english', level: 'basic', q: 'What is the opposite of BIG?', options: ['Tall', 'Small', 'Fast', 'Hot'], answer: 1, hint: 'An ant is __.' },
  { subject: 'english', level: 'basic', q: 'Which letter comes after G?', options: ['F', 'H', 'I', 'J'], answer: 1, hint: 'A B C D E F G __' },
  { subject: 'english', level: 'basic', q: 'How many vowels are in English?', options: ['3', '4', '5', '6'], answer: 2, hint: 'A, E, I, O, U.' },
  { subject: 'english', level: 'basic', q: 'What is the plural of CAT?', options: ['Cates', 'Cats', 'Catss', 'Caties'], answer: 1, hint: 'Just add “s”.' },
  { subject: 'english', level: 'basic', q: 'Choose the correct spelling:', options: ['Aple', 'Apple', 'Appel', 'Appl'], answer: 1, hint: 'A red crunchy fruit!' },
  { subject: 'english', level: 'basic', q: 'What is the opposite of HOT?', options: ['Warm', 'Cold', 'Sunny', 'Dry'], answer: 1, hint: 'Ice cream is __.' },
  { subject: 'english', level: 'basic', q: 'Fill in: “She __ a happy girl.”', options: ['are', 'is', 'am', 'were'], answer: 1, hint: 'Use “is” with he/she/it.' },
  { subject: 'english', level: 'basic', q: 'Which word rhymes with SUN?', options: ['Fun', 'Cat', 'Dog', 'Pen'], answer: 0, hint: 'Ends with “-un”.' },
  { subject: 'english', level: 'basic', q: 'What is the opposite of DAY?', options: ['Light', 'Morning', 'Night', 'Sun'], answer: 2, hint: 'When stars shine!' },
  { subject: 'english', level: 'basic', q: 'Pick the article: “__ elephant”', options: ['a', 'an', 'the', 'at'], answer: 1, hint: 'Starts with vowel “e”.' },

  // ===================== ENGLISH — JUNIOR =====================
  { subject: 'english', level: 'junior', q: 'What is the plural of CHILD?', options: ['Childs', 'Children', 'Childes', 'Childrens'], answer: 1, hint: 'It’s an irregular plural!' },
  { subject: 'english', level: 'junior', q: 'Find the verb: “Riya runs fast.”', options: ['Riya', 'runs', 'fast', 'none'], answer: 1, hint: 'An action word!' },
  { subject: 'english', level: 'junior', q: 'Opposite of BRAVE?', options: ['Bold', 'Coward', 'Kind', 'Strong'], answer: 1, hint: 'Someone who gets scared easily.' },
  { subject: 'english', level: 'junior', q: 'Synonym of HAPPY?', options: ['Sad', 'Angry', 'Joyful', 'Tired'], answer: 2, hint: 'Same meaning word.' },
  { subject: 'english', level: 'junior', q: 'Choose the correct spelling:', options: ['Becuse', 'Because', 'Becauze', 'Becasue'], answer: 1, hint: 'Big Elephants Can Always Understand Small Elephants.' },
  { subject: 'english', level: 'junior', q: 'Past tense of “GO”?', options: ['Goed', 'Going', 'Went', 'Gone'], answer: 2, hint: 'Yesterday I __ to school.' },
  { subject: 'english', level: 'junior', q: 'Which word is an adjective?', options: ['Jump', 'Beautiful', 'Table', 'Quickly'], answer: 1, hint: 'A describing word!' },
  { subject: 'english', level: 'junior', q: 'Plural of MOUSE (animal)?', options: ['Mouses', 'Mice', 'Mousies', 'Meese'], answer: 1, hint: 'Starts with M, ends with -ice.' },
  { subject: 'english', level: 'junior', q: 'Opposite of ANCIENT?', options: ['Old', 'Modern', 'Rusty', 'Heavy'], answer: 1, hint: 'Something new & current.' },
  { subject: 'english', level: 'junior', q: 'Fill in: “They __ playing chess.”', options: ['is', 'am', 'are', 'was'], answer: 2, hint: '“They” is plural.' },

  // ===================== ENGLISH — SMART =====================
  { subject: 'english', level: 'smart', q: 'What is a synonym of “ENORMOUS”?', options: ['Tiny', 'Huge', 'Weak', 'Silent'], answer: 1, hint: 'Like a whale!' },
  { subject: 'english', level: 'smart', q: 'Choose the correctly spelled word:', options: ['Recieve', 'Receive', 'Receeve', 'Recive'], answer: 1, hint: '“i before e except after c”.' },
  { subject: 'english', level: 'smart', q: 'Which figure of speech: “Time is a thief”?', options: ['Simile', 'Metaphor', 'Noun', 'Verb'], answer: 1, hint: 'Direct comparison without “like” or “as”.' },
  { subject: 'english', level: 'smart', q: 'Opposite of “GENEROUS”?', options: ['Kind', 'Selfish', 'Friendly', 'Polite'], answer: 1, hint: 'Doesn’t like to share.' },
  { subject: 'english', level: 'smart', q: 'Which is an adverb in: “He spoke softly.”', options: ['He', 'spoke', 'softly', 'none'], answer: 2, hint: 'Often ends in -ly.' },
  { subject: 'english', level: 'smart', q: 'Correct passive: “She wrote a letter.”', options: ['A letter was written by her.', 'A letter is write by her.', 'She is written letter.', 'Letter wrote her.'], answer: 0, hint: 'Use “was written”.' },
  { subject: 'english', level: 'smart', q: 'Meaning of idiom “Piece of cake”?', options: ['Hard task', 'Very easy', 'Sweet food', 'Birthday party'], answer: 1, hint: 'Super simple!' },
  { subject: 'english', level: 'smart', q: 'Plural of “LEAF”?', options: ['Leafs', 'Leaves', 'Leavs', 'Leafes'], answer: 1, hint: 'f changes to -ves.' },
  { subject: 'english', level: 'smart', q: 'One word for “person who loves books”?', options: ['Bibliophile', 'Athlete', 'Chef', 'Pilot'], answer: 0, hint: 'Biblio means book.' },
  { subject: 'english', level: 'smart', q: 'Choose the preposition: “The book is on the table.”', options: ['book', 'is', 'on', 'table'], answer: 2, hint: 'Shows position!' },

  // ===================== HINDI — BASIC =====================
  { subject: 'hindi', level: 'basic', q: '‘दिन’ का विलोम शब्द क्या है?', options: ['सुबह', 'रात', 'धूप', 'चाँद'], answer: 1, hint: 'जब तारे चमकते हैं!' },
  { subject: 'hindi', level: 'basic', q: 'भारत का राष्ट्रीय फल कौन-सा है?', options: ['सेब', 'केला', 'आम', 'अंगूर'], answer: 2, hint: 'फलों का राजा!' },
  { subject: 'hindi', level: 'basic', q: '‘बड़ा’ का विलोम शब्द क्या है?', options: ['छोटा', 'लंबा', 'मोटा', 'ऊँचा'], answer: 0, hint: 'हाथी बड़ा है, चींटी __ है।' },
  { subject: 'hindi', level: 'basic', q: 'हिंदी वर्णमाला का पहला अक्षर कौन-सा है?', options: ['क', 'अ', 'म', 'न'], answer: 1, hint: 'अ से अनार!' },
  { subject: 'hindi', level: 'basic', q: '‘खुश’ का उल्टा शब्द?', options: ['अच्छा', 'दुखी', 'हँसना', 'तेज़'], answer: 1, hint: 'रोने जैसा महसूस होना।' },
  { subject: 'hindi', level: 'basic', q: 'सही शब्द चुनें:', options: ['कमल', 'कमाल्', 'कमल्', 'कॉम'], answer: 0, hint: 'भारत का राष्ट्रीय फूल!' },
  { subject: 'hindi', level: 'basic', q: '‘पानी’ को और क्या कहते हैं?', options: ['आग', 'जल', 'वायु', 'मिट्टी'], answer: 1, hint: 'ज से शुरू होता है।' },
  { subject: 'hindi', level: 'basic', q: 'गाय हमें क्या देती है?', options: ['शहद', 'दूध', 'ऊन', 'तेल'], answer: 1, hint: 'सफेद और ताक़तवर!' },
  { subject: 'hindi', level: 'basic', q: '‘ऊपर’ का विलोम शब्द?', options: ['दाएँ', 'नीचे', 'आगे', 'पीछे'], answer: 1, hint: 'ज़मीन की तरफ!' },
  { subject: 'hindi', level: 'basic', q: '‘किताब’ का बहुवचन क्या है?', options: ['किताबें', 'किताबो', 'किताबियाँ', 'किताबे'], answer: 0, hint: 'एक किताब, कई __।' },

  // ===================== HINDI — JUNIOR =====================
  { subject: 'hindi', level: 'junior', q: '‘सूर्य’ का पर्यायवाची शब्द कौन-सा है?', options: ['चाँद', 'रवि', 'तारा', 'बादल'], answer: 1, hint: 'र से शुरू होने वाला नाम।' },
  { subject: 'hindi', level: 'junior', q: '‘सत्य’ का विलोम शब्द क्या है?', options: ['सच', 'असत्य', 'अच्छा', 'धर्म'], answer: 1, hint: 'शुरू में ‘अ’ जोड़ो!' },
  { subject: 'hindi', level: 'junior', q: '“आँख का तारा” मुहावरे का अर्थ?', options: ['चमकदार आँख', 'बहुत प्यारा', 'गुस्सा होना', 'डर जाना'], answer: 1, hint: 'मम्मी-पापा के लिए बच्चे!' },
  { subject: 'hindi', level: 'junior', q: '‘पेड़’ का पर्यायवाची शब्द?', options: ['वृक्ष', 'फूल', 'नदी', 'पत्थर'], answer: 0, hint: 'व से शुरू होता है।' },
  { subject: 'hindi', level: 'junior', q: 'हिंदी दिवस कब मनाया जाता है?', options: ['15 अगस्त', '2 अक्टूबर', '14 सितंबर', '26 जनवरी'], answer: 2, hint: 'सितंबर के महीने में!' },
  { subject: 'hindi', level: 'junior', q: '‘वीर’ का स्त्रीलिंग क्या है?', options: ['वीरनी', 'वीरांगना', 'वीरा', 'वीरी'], answer: 1, hint: 'रानी लक्ष्मीबाई एक __ थीं।' },
  { subject: 'hindi', level: 'junior', q: '‘लड़का’ का बहुवचन?', options: ['लड़कियाँ', 'लड़के', 'लड़कों', 'लड़काई'], answer: 1, hint: 'एक लड़का, दो __।' },
  { subject: 'hindi', level: 'junior', q: '‘अंधेरा’ का विलोम शब्द?', options: ['रात', 'उजाला', 'काला', 'शाम'], answer: 1, hint: 'रोशनी से जुड़ा शब्द।' },
  { subject: 'hindi', level: 'junior', q: '‘पृथ्वी’ का पर्यायवाची?', options: ['आकाश', 'धरती', 'समुद्र', 'पवन'], answer: 1, hint: 'ध से शुरू होता है।' },
  { subject: 'hindi', level: 'junior', q: 'संज्ञा किसे कहते हैं?', options: ['क्रिया को', 'किसी नाम को', 'रंग को', 'आवाज़ को'], answer: 1, hint: 'व्यक्ति, वस्तु या स्थान का नाम।' },

  // ===================== HINDI — SMART =====================
  { subject: 'hindi', level: 'smart', q: '“नौ दो ग्यारह होना” का अर्थ क्या है?', options: ['जोड़ करना', 'भाग जाना', 'सो जाना', 'लड़ाई करना'], answer: 1, hint: 'चोर पुलिस को देखकर __ हो गया!' },
  { subject: 'hindi', level: 'smart', q: '‘कमल’ का पर्यायवाची शब्द कौन-सा है?', options: ['पंकज', 'पावक', 'पवन', 'प्रभाकर'], answer: 0, hint: 'पंक (कीचड़) में जन्म लेने वाला।' },
  { subject: 'hindi', level: 'smart', q: '‘इच्छा’ का सही संधि-विच्छेद या विलोम — विलोम क्या है?', options: ['अनिच्छा', 'कामना', 'आशा', 'विश्वास'], answer: 0, hint: 'इच्छा न होना!' },
  { subject: 'hindi', level: 'smart', q: '“जो सब कुछ जानता हो” के लिए एक शब्द?', options: ['अल्पज्ञ', 'सर्वज्ञ', 'विद्वान', 'शिक्षक'], answer: 1, hint: 'सर्व + ज्ञ।' },
  { subject: 'hindi', level: 'smart', q: '‘मित्र’ का विलोम शब्द क्या है?', options: ['दोस्त', 'सखा', 'शत्रु', 'बंधु'], answer: 2, hint: 'दुश्मन के लिए शुद्ध शब्द।' },
  { subject: 'hindi', level: 'smart', q: '“सूर्य + उदय” की सही संधि क्या होगी?', options: ['सूर्यदय', 'सूर्योदय', 'सूरयोदय', 'सूर्यादय'], answer: 1, hint: 'अ + उ = ओ।' },
  { subject: 'hindi', level: 'smart', q: '‘आकाश’ का पर्यायवाची शब्द?', options: ['गगन', 'धरा', 'नीर', 'अग्नि'], answer: 0, hint: 'ग से शुरू!' },
  { subject: 'hindi', level: 'smart', q: '“ईद का चाँद होना” का अर्थ?', options: ['बहुत सुंदर', 'बहुत दिनों बाद दिखना', 'रोशनी फैलाना', 'छुप जाना'], answer: 1, hint: 'जो कम दिखाई दे!' },
  { subject: 'hindi', level: 'smart', q: '‘सज्जन’ का विलोम शब्द?', options: ['अच्छा', 'दुर्जन', 'मित्र', 'साधु'], answer: 1, hint: 'दुर + जन।' },
  { subject: 'hindi', level: 'smart', q: '“जिसका कोई अंत न हो”?', options: ['अमर', 'अनंत', 'अचल', 'अजेय'], answer: 1, hint: 'अ + नंत।' },
];

export function getRandomQuestion({ subjects = [], level = 'basic', usedSet = null } = {}) {
  const activeSubjects = subjects.length > 0 ? subjects : SUBJECTS.map((s) => s.id);
  let pool = QUESTIONS.filter((q) => activeSubjects.includes(q.subject) && q.level === level);
  if (pool.length === 0) {
    pool = QUESTIONS.filter((q) => activeSubjects.includes(q.subject));
  }
  if (pool.length === 0) pool = QUESTIONS;

  if (usedSet) {
    const unused = pool.filter((q) => !usedSet.has(q.q));
    if (unused.length > 0) {
      pool = unused;
    } else {
      usedSet.clear();
    }
  }
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (usedSet) usedSet.add(picked.q);
  return picked;
}

export function getSubjectMeta(subjectId) {
  return SUBJECTS.find((s) => s.id === subjectId) || SUBJECTS[0];
}
