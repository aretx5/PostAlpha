// Shared option lists matching the official AlphaPost tool fields.
export const LANGUAGES_37 = ['English','Urdu','Roman Urdu','Hindi','Hinglish','Punjabi (Shahmukhi)','Punjabi (Gurmukhi)','Pashto','Sindhi','Bangla','Arabic','Persian','Turkish','Indonesian','Malay','Spanish','Portuguese','French','German','Italian','Dutch','Russian','Ukrainian','Polish','Romanian','Greek','Czech','Hungarian','Swedish','Norwegian','Danish','Finnish','Japanese','Korean','Chinese (Simplified)','Vietnamese','Thai'];
export const LANGUAGES_14 = ['English','Urdu','Roman Urdu','Hindi','Hinglish','Bangla','Punjabi (Shahmukhi)','Pashto','Sindhi','Arabic','Spanish','Portuguese','Indonesian','Turkish'];
export const LANGUAGES_10 = ['Urdu','Roman Urdu','English','Hindi','Hinglish','Bangla','Punjabi (Shahmukhi)','Pashto','Arabic','Spanish'];
export const LANGUAGES_40 = [...LANGUAGES_37, 'Tagalog', 'Swahili', 'Hebrew'];
export const VOICE_NAMES = [
  { name: 'Puck', desc: 'Bright and upbeat', gender: 'Male', pitch: 1.1, rate: 1.02 },
  { name: 'Charon', desc: 'Deep and calm', gender: 'Male', pitch: 0.8, rate: 0.95 },
  { name: 'Fenrir', desc: 'Strong and bold', gender: 'Male', pitch: 0.7, rate: 0.98 },
  { name: 'Kore', desc: 'Clear and friendly', gender: 'Female', pitch: 1.15, rate: 1.0 },
  { name: 'Aoede', desc: 'Soft and warm', gender: 'Female', pitch: 1.25, rate: 0.96 },
  { name: 'Leda', desc: 'Young and fresh', gender: 'Female', pitch: 1.35, rate: 1.05 },
  { name: 'Zephyr', desc: 'Smooth narrator', gender: 'Male', pitch: 0.95, rate: 0.97 },
];
export const TEXT_DESIGNS = [
  { id: 'black-yellow', name: 'Black bars, yellow words', bar: '#000000', text: '#ffffff', accent: '#facc15' },
  { id: 'white-red', name: 'White bars, red box', bar: '#ffffff', text: '#111111', accent: '#dc2626' },
  { id: 'blurred', name: 'Blurred photo bars', bar: 'rgba(20,30,28,.55)', text: '#ffffff', accent: '#34d399' },
  { id: 'full-top', name: 'Full video, text on top', bar: 'transparent', text: '#ffffff', accent: '#facc15' },
];
export const SUBJECT_GROUPS = {
  'Stories and facts': ['Amazing facts','True stories','History mysteries','Space facts','Animal facts','Ocean mysteries','Unsolved mysteries','Scary stories','Motivational stories','Success stories','Life lessons','Psychology facts','Human body facts','Science facts','Inventions','Ancient history','World records','Strange places','Lost cities','Famous last words'],
  'Money and business': ['Online earning','Freelancing tips','Business ideas','Side hustles','Passive income','Marketing tips','Social media growth','YouTube growth','Blogging tips','SEO tips','Affiliate marketing','E-commerce','Investing basics','Saving money','Productivity','AI tools','Tech news','Gadget reviews','App reviews','Website tips'],
  'Health and life': ['Health tips','Home remedies','Weight loss','Fitness at home','Mental health','Sleep tips','Healthy food','Skin care','Hair care','Beauty tips','Parenting tips','Relationship advice','Study tips','Exam preparation','English learning','Urdu poetry','Quotes','Daily duas','Islamic stories','Ramadan tips'],
  'Entertainment': ['Movie facts','Celebrity news','Cricket','Football','WWE','Gaming','Roblox','Minecraft','GTA 6','Free Fire','PUBG Mobile','Anime','Bollywood','Music facts','Comedy','Funny animals','Magic tricks','Riddles','Quiz questions','Personality tests'],
  'News and world': ['Pakistan news','World news','Weather','Cars','Bikes','Travel places','Food recipes','Street food','Fashion','Home decor','DIY projects','Gardening','Pets','Dogs','Cats','Birds','Nature','Photography tips','Village life','City life'],
  'Kids and family': ['Kids stories','Moral stories','Bedtime stories','Counting for kids','ABC learning','Drawing ideas','Craft ideas','School life','Friendship','Family tips'],
  'More subjects': ['Luxury life','Rich lifestyle','Abandoned places','Survival tips','Life hacks','Kitchen hacks','Cleaning hacks','Phone tricks','WhatsApp tricks','Computer tips','History of Pakistan','Famous personalities','Sports records','Olympics','Space missions','Robots','Future technology','Climate','Earth facts','Volcanoes','Earthquakes'],
};
export const SUBJECTS = Object.values(SUBJECT_GROUPS).flat();
export const COUNTRIES_50 = ['Pakistan','India','United States','United Kingdom','Bangladesh','Nepal','Sri Lanka','UAE','Saudi Arabia','Canada','Australia','Germany','France','Spain','Italy','Netherlands','Brazil','Mexico','Argentina','Indonesia','Malaysia','Philippines','Vietnam','Thailand','Japan','South Korea','China','Turkey','Egypt','Nigeria','South Africa','Kenya','Ghana','Morocco','Algeria','Iraq','Iran','Afghanistan','Uzbekistan','Kazakhstan','Russia','Ukraine','Poland','Romania','Greece','Portugal','Sweden','Norway','Ireland','New Zealand'];
export const QUIZ_CATEGORIES = ['Football','Cricket','Roblox','GTA 6','Minecraft','Free Fire / PUBG','Anime','Movies','Bollywood','Music','General Knowledge','Science','Space','History','Geography / Flags','Logos','Riddles / Emoji','Islamic','Math','English','Animals','Food','Cars','Tech / AI','Personality','WWE / NBA'];
export const NAIL_IDEAS = ['French tips with gold line','Pink ombre almond nails','Red bridal nails','Black matte with silver art','Pastel spring flowers','Chrome mirror nails','White marble nails','Butterfly nail art','Heart Valentine nails','Eid mehndi-style nails','Glitter party nails','Nude office nails','Blue ocean waves','Leopard print nails','Checkerboard nails','Pearl wedding nails','Green emerald nails','Short natural nails'];
export const MUSIC_STYLES = ['Phonk','Brazilian Funk','House Phonk','Drift Phonk','Lofi','Study','Gym','Epic','Chill','Trap','Anime','Horror'];
export const AUDIO_CATEGORIES = ['Horror story','Love story','Moral story','True crime','Village story','Jinn story','Historical story','Motivational story','Kids story','Mystery story'];
export const BRAND_STYLES = ['Breaking news','Headline bar','Post card','Caption boxes','Story time','Did you know','Quote','Half and half','Magazine','Top text','Colour frame','Classic','TV news','Vote post','Movie scene','Photo print','Phone note','Neon glow','Colour wash','Big text'];
export const FACELESS_STYLES = ['Auto','Archive','Newsroom','Orbit','Noir','Luxe','Terra','Neon','Blaze'];
export const TRANSITIONS = ['Mix all','Fade','Zoom in','Zoom out','Slide left','Slide right','Slide up','Slide down','Whip pan','Blur','Flash','Spin','Flip','Cube','Door open','Circle open','Diamond','Glitch','Shake','Bounce','Ken Burns','Parallax','Cut','Dissolve','Wipe','Iris','Pixelate','Swirl','Ripple','Page turn','Film burn','Light leak','Strobe','Tilt','Roll','Squeeze','Stretch','Mirror','Kaleidoscope','Vortex','None'];
export const POST_LENGTHS = [
  { id: 'short', name: 'Short — 30 to 60 words', words: '30-60' },
  { id: 'medium', name: 'Medium — 60 to 110 words', words: '60-110' },
  { id: 'long', name: 'Long — 120 to 180 words', words: '120-180' },
];
export const langCode = l => ({ Urdu: 'ur', 'Roman Urdu': 'ur', Hindi: 'hi', Hinglish: 'hi', Bangla: 'bn', Arabic: 'ar', Spanish: 'es', Portuguese: 'pt', French: 'fr', German: 'de', Turkish: 'tr', Indonesian: 'id', 'Chinese (Simplified)': 'zh', Japanese: 'ja', Korean: 'ko', Russian: 'ru' }[l] || 'en');
