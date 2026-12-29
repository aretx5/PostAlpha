export const CATEGORIES = ['Main', 'Social posting', 'Videos and voice', 'Blogging', 'Pinterest', 'Research and SEO', 'More tools', 'Community'];
// Complete tool registry matching the official AlphaPost inside-dashboard toolset
// (39 sidebar items + 34 home cards, deduped) plus PostAlpha extras.
// Every href opens a real, working tool. TOOL_COUNT is the single source of truth.
export const TOOLS = [
  { name: 'Home', cat: 'Main', desc: 'Your dashboard: stats, accounts and every tool', href: '/app', icon: 'LayoutDashboard' },
  { name: 'New post', cat: 'Main', desc: 'Write once, post to every connected account', href: '/app/composer', icon: 'SquarePen' },
  { name: 'Post from my gallery', cat: 'Main', desc: 'Pick a photo or video from your device and post it', href: '/app/composer?gallery=1', icon: 'Images' },
  { name: 'Auto post', cat: 'Main', desc: 'AI writes and posts for you on a schedule', href: '/app/automations', icon: 'Bot' },
  { name: 'AI writes for me', cat: 'Main', desc: 'Give a topic once, AI posts fresh content daily', href: '/app/automations', icon: 'Sparkles' },
  { name: 'My website', cat: 'Main', desc: 'Connect your blog or RSS feed and share articles', href: '/app/website', icon: 'Globe' },
  { name: 'Share from my website', cat: 'Main', desc: 'Every new article shared to your accounts', href: '/app/website', icon: 'Rss' },
  { name: 'Turn a link into posts', cat: 'Main', desc: 'Paste any link, get 5 ready social posts', href: '/app/link-posts', icon: 'Link2', isNew: true },
  { name: 'Trending', cat: 'Main', desc: 'What people search today in your country and niche', href: '/app/trending', icon: 'TrendingUp' },
  { name: 'Gemini', cat: 'Main', desc: 'Add your free Gemini key that powers every AI tool', href: '/app/gemini', icon: 'KeyRound' },
  { name: 'Branding', cat: 'Main', desc: 'Your page name, hook line and colors on every design', href: '/app/branding', icon: 'Palette' },
  { name: 'Posts', cat: 'Main', desc: 'Drafts, scheduled, sent and failed posts', href: '/app/queue', icon: 'CalendarClock' },
  { name: 'Accounts', cat: 'Main', desc: 'Connect once, post everywhere from one login', href: '/app/accounts', icon: 'Users' },
  { name: 'AI Studio', cat: 'Main', desc: 'All AI writers in one place with your Gemini key', href: '/app/ai-studio', icon: 'Sparkles' },
  { name: 'Caption and Hashtags', cat: 'Social posting', desc: 'Captions with hashtags that fit the platform', href: '/app/ai-studio?tool=caption', icon: 'Hash' },
  { name: 'Threads Grow', cat: 'Social posting', desc: 'A 14, 21 or 30 day Threads growth plan', href: '/app/ai-studio?tool=threads', icon: 'AtSign', isNew: true },
  { name: 'Prompts Content', cat: 'Videos and voice', desc: 'Before/after image prompts plus blog and reel ideas', href: '/app/ai-studio?tool=prompts', icon: 'Images', isNew: true },
  { name: 'Faceless Studio', cat: 'Videos and voice', desc: 'Faceless reels from 24+ topics, voice and subtitles', href: '/app/faceless', icon: 'VenetianMask', isNew: true },
  { name: 'Video automation', cat: 'Videos and voice', desc: 'Faceless videos made and queued on a schedule', href: '/app/faceless?mode=automation', icon: 'Bot' },
  { name: 'Shorts Generator', cat: 'Videos and voice', desc: 'Up to 5 shorts with hook, script and caption each', href: '/app/ai-studio?tool=shortsgen', icon: 'Zap', isNew: true },
  { name: 'Shorts Maker', cat: 'Videos and voice', desc: 'Cut a long video into vertical shorts on your device', href: '/app/shorts-maker', icon: 'Scissors' },
  { name: 'Bee TikTok', cat: 'Videos and voice', desc: 'Long video to TikTok-ready vertical clips', href: '/app/shorts-maker?mode=bee', icon: 'Music2', isNew: true },
  { name: 'Audio Maker', cat: 'Videos and voice', desc: 'Long audio stories in parts, ready to listen', href: '/app/ai-studio?tool=audio', icon: 'AudioLines', isNew: true },
  { name: 'Music Scripts', cat: 'Videos and voice', desc: 'Phonk, funk and BGM prompts for AI music tools', href: '/app/ai-studio?tool=music', icon: 'Music', isNew: true },
  { name: 'Music Scripts Maker', cat: 'Videos and voice', desc: 'Music prompt, structure and lyrics in one go', href: '/app/ai-studio?tool=music', icon: 'Music', isNew: true },
  { name: 'Video Translator', cat: 'Videos and voice', desc: 'Translate subtitles and scripts, download the .srt', href: '/app/video-translator', icon: 'Languages' },
  { name: 'Insta Carousel', cat: 'Videos and voice', desc: 'Instagram carousel slides, download as PNG', href: '/app/carousel?preset=insta', icon: 'Layers' },
  { name: 'FB Carousel', cat: 'Videos and voice', desc: 'Facebook carousel slides, download as PNG', href: '/app/carousel?preset=fb', icon: 'Layers' },
  { name: 'Scripts Maker', cat: 'Videos and voice', desc: '5 hooks first, then the full spoken script', href: '/app/ai-studio?tool=script', icon: 'Clapperboard' },
  { name: 'Voice Maker', cat: 'Videos and voice', desc: 'Turn a script into a voice in your browser', href: '/app/voice', icon: 'Mic' },
  { name: 'Video Editor', cat: 'Videos and voice', desc: 'Trim, add text and your brand bar, download', href: '/app/video-editor', icon: 'Video' },
  { name: 'Reel Maker', cat: 'Videos and voice', desc: 'Vertical 1080x1920 video made in your browser', href: '/app/reel-maker', icon: 'Video' },
  { name: 'Bilibili', cat: 'Videos and voice', desc: 'Chinese title, description, tags and script', href: '/app/ai-studio?tool=bilibili', icon: 'Tv', isNew: true },
  { name: 'Blogger', cat: 'Blogging', desc: 'AI articles for your Blogger blog, export ready', href: '/app/blogger', icon: 'BookOpen' },
  { name: 'News Maker', cat: 'Blogging', desc: 'Fresh news articles from headlines, any language', href: '/app/ai-studio?tool=news', icon: 'Newspaper' },
  { name: 'Quiz Maker', cat: 'Blogging', desc: 'Playable quizzes for your blog, embed anywhere', href: '/app/quiz', icon: 'CircleHelp', isNew: true },
  { name: 'WordPress', cat: 'Blogging', desc: 'Articles and automation on your WordPress site', href: '/app/wordpress', icon: 'Globe' },
  { name: 'Traffic Gainer', cat: 'Blogging', desc: 'A reel from your article that sends blog traffic', href: '/app/ai-studio?tool=traffic', icon: 'TrendingUp', isNew: true },
  { name: 'Alpha Blogging', cat: 'Blogging', desc: 'Your pictures become full SEO blog articles', href: '/app/alpha-blogging', icon: 'Image' },
  { name: 'Blog Article Writer', cat: 'Blogging', desc: 'Full SEO article from a topic, ready for your blog', href: '/app/ai-studio?tool=article', icon: 'FileText' },
  { name: 'Article Library', cat: 'Blogging', desc: 'Every article you generated, saved in one place', href: '/app/articles', icon: 'Library' },
  { name: 'Pin Affiliate', cat: 'Pinterest', desc: 'Affiliate product to pin title, text and caption', href: '/app/ai-studio?tool=pinaffiliate', icon: 'Pin', isNew: true },
  { name: 'Pin Maker', cat: 'Pinterest', desc: 'Tall pin from your photo, hook text and brand bar', href: '/app/pin-maker', icon: 'Pin' },
  { name: 'Pin Blogger', cat: 'Pinterest', desc: 'One topic becomes an article plus a pin', href: '/app/ai-studio?tool=pinblogger', icon: 'Pin' },
  { name: 'Pinterest Prompts', cat: 'Pinterest', desc: 'Tall pin image prompts for AI image tools', href: '/app/ai-studio?tool=pinterest', icon: 'Sparkles' },
  { name: 'Keyword Research', cat: 'Research and SEO', desc: 'Keywords, search intent and article angles', href: '/app/ai-studio?tool=keywords', icon: 'Search' },
  { name: 'AEO Checker', cat: 'Research and SEO', desc: 'Check if AI answers can quote your site', href: '/app/seo', icon: 'ScanSearch' },
  { name: 'Emulator Free', cat: 'More tools', desc: 'Free Android emulators for your PC, compared', href: '/app/emulator', icon: 'MonitorSmartphone' },
  { name: 'Community', cat: 'Community', desc: 'Ask, answer and learn with other creators', href: '/app/community', icon: 'Users' },
];
export const TOOL_COUNT = TOOLS.length;
export const toolByName = name => TOOLS.find(t => t.name === name);

// Official AlphaPost sidebar order (39 items).
export const SIDEBAR_TOOLS = ['Home','New post','Auto post','My website','Trending','Gemini','Branding','Posts','Accounts','Prompts Content','Faceless Studio','Shorts Generator','Threads Grow','Audio Maker','Music Scripts','Video automation','Shorts Maker','Pin Affiliate','Pin Maker','Video Translator','Insta Carousel','FB Carousel','Blogger','News Maker','Quiz Maker','Bilibili','Pin Blogger','Emulator Free','Bee TikTok','Scripts Maker','Voice Maker','Video Editor','WordPress','Traffic Gainer','Pinterest Prompts','Alpha Blogging','Keyword Research','AEO Checker','Community'];
// Official AlphaPost home cards order (34 cards).
export const HOME_TOOLS = ['Post from my gallery','AI writes for me','Share from my website','Turn a link into posts','Shorts Generator','Prompts Content','Faceless Studio','Bilibili','Quiz Maker','Threads Grow','Audio Maker','Music Scripts Maker','Alpha Blogging','Pinterest Prompts','Traffic Gainer','WordPress','Video Editor','Scripts Maker','Voice Maker','Bee TikTok','Emulator Free','Video automation','Shorts Maker','Video Translator','Insta Carousel','FB Carousel','Pin Affiliate','Pin Maker','Pin Blogger','News Maker','Blogger','Keyword Research','AEO Checker','Community'];
export const PLATFORMS = ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'Pinterest', 'X', 'Threads', 'Telegram', 'Bluesky', 'Dailymotion', 'WordPress', 'Blogger'];
export const SOCIAL_PLATFORMS = ['Facebook Page', 'Instagram', 'X', 'Threads', 'Pinterest', 'Telegram', 'TikTok', 'YouTube', 'Dailymotion', 'Bluesky'];
