-- Seed blog categories and sample published posts.
INSERT INTO public.blog_categories (slug, name) VALUES
  ('learning', 'শেখা'),
  ('career', 'ক্যারিয়ার'),
  ('tech', 'প্রযুক্তি'),
  ('productivity', 'প্রোডাক্টিভিটি')
ON CONFLICT (slug) DO NOTHING;

WITH author AS (
  SELECT user_id FROM public.profiles ORDER BY created_at LIMIT 1
), cats AS (
  SELECT id, slug FROM public.blog_categories
)
INSERT INTO public.blog_posts (slug, title, excerpt, content, cover_image_url, status, published_at, author_id, category_id)
SELECT
  v.slug, v.title, v.excerpt, v.content, v.cover, 'published'::post_status, now() - (v.days || ' days')::interval,
  (SELECT user_id FROM author),
  (SELECT id FROM cats WHERE slug = v.cat)
FROM (VALUES
  ('how-to-learn-faster', 'দ্রুত শেখার ৭টি বিজ্ঞানসম্মত কৌশল',
   'নতুন বিষয় শেখার গতি দ্বিগুণ করার জন্য কগনিটিভ সায়েন্স যা বলে।',
   E'আমরা যখন নতুন কিছু শিখি, মস্তিষ্কে নতুন স্নায়বিক সংযোগ তৈরি হয়। কিন্তু সব শেখার পদ্ধতি সমান কার্যকর নয়।\n\nগবেষণা বলছে, "active recall" — অর্থাৎ নোট পড়ার বদলে নিজেকে প্রশ্ন করা — শেখার দক্ষতা ৫০% পর্যন্ত বাড়িয়ে দেয়।\n\nএই প্রবন্ধে আমরা সাতটি প্রমাণিত কৌশল নিয়ে আলোচনা করব যা আপনার শেখার গতি বাড়িয়ে দেবে।',
   'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=1200&q=80', 'learning', 1),
  ('career-switch-to-tech', 'নন-টেক থেকে টেক ক্যারিয়ারে পরিবর্তন: একটি বাস্তব রোডম্যাপ',
   'যেকোনো ব্যাকগ্রাউন্ড থেকে সফটওয়্যার ইন্ডাস্ট্রিতে প্রবেশ করার পথ।',
   E'প্রতি বছর হাজার হাজার বাঙালি পেশাজীবী তাদের ক্যারিয়ার বদলে টেক ইন্ডাস্ট্রিতে আসছেন। কিন্তু পথটা সহজ নয়।\n\nপ্রথম ছয় মাস: ভিত্তি তৈরি। প্রোগ্রামিং, কম্পিউটার সায়েন্সের মৌলিক ধারণা।\n\nপরবর্তী ছয় মাস: প্রজেক্ট, পোর্টফোলিও, কমিউনিটিতে অংশগ্রহণ।\n\nএই গাইডে প্রতিটি ধাপ বিস্তারিত আলোচনা করা হয়েছে।',
   'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&q=80', 'career', 4),
  ('python-for-data-analysis', 'ডেটা অ্যানালিসিসের জন্য Python: কোথা থেকে শুরু করবেন',
   'প্যান্ডাস, নাম্পাই এবং জুপিটার নোটবুক দিয়ে যাত্রা শুরু।',
   E'Python আজ ডেটা সায়েন্স ইন্ডাস্ট্রির লিঙ্গুয়া ফ্রাঙ্কা। কেন? কারণ এর সিনট্যাক্স পরিষ্কার, এবং এর ইকোসিস্টেমে শক্তিশালী লাইব্রেরি আছে।\n\nএই প্রবন্ধে আমরা শূন্য থেকে শুরু করে প্রথম ডেটা অ্যানালিসিস প্রজেক্ট পর্যন্ত যাব।',
   'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80', 'tech', 7),
  ('deep-work-bn', 'ডিপ ওয়ার্ক: যেভাবে গভীর মনোযোগ আপনার ক্যারিয়ার বদলে দেবে',
   'Cal Newport-এর ডিপ ওয়ার্ক ধারণা বাঙালি পেশাজীবীর জন্য।',
   E'বিক্ষিপ্ত মনোযোগের যুগে গভীর মনোযোগ একটি দুর্লভ দক্ষতা। যিনি দিনে চার ঘণ্টা গভীর কাজ করতে পারেন, তিনি অন্যদের চেয়ে কয়েক গুণ এগিয়ে যান।\n\nএই প্রবন্ধে ডিপ ওয়ার্ক রুটিন, এর সুবিধা, এবং বাস্তবায়নের পদ্ধতি নিয়ে আলোচনা।',
   'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&q=80', 'productivity', 10),
  ('javascript-2026', '২০২৬-এ JavaScript: যা শিখলে আপনি প্রাসঙ্গিক থাকবেন',
   'টাইপস্ক্রিপ্ট, সার্ভার কম্পোনেন্ট, এবং AI টুলিং।',
   E'JavaScript ইকোসিস্টেম দ্রুত পরিবর্তনশীল। ২০২৬ সালে একজন আধুনিক JS ডেভেলপারের যা জানা উচিত:\n\n১. TypeScript (অপশনাল নয়)\n২. React Server Components\n৩. Edge রানটাইম\n৪. AI-এর সাথে কাজ করার দক্ষতা',
   'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=1200&q=80', 'tech', 14),
  ('learning-bengali-resources', 'বাংলায় শেখার সেরা রিসোর্স যা আপনি হয়তো জানেন না',
   'অনলাইন বাংলা শিক্ষা ইকোসিস্টেম দ্রুত বাড়ছে — এখানে সেরাগুলো।',
   E'বাংলায় উচ্চমানের শিক্ষামূলক কন্টেন্টের অভাব অনেকদিনের অভিযোগ। কিন্তু গত কয়েক বছরে চিত্র দ্রুত পাল্টাচ্ছে।\n\nএই তালিকায় আমরা প্রোগ্রামিং থেকে গণিত, ফিন্যান্স থেকে ইতিহাস — প্রতিটি বিষয়ের সেরা বাংলা রিসোর্স তুলে ধরব।',
   'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200&q=80', 'learning', 21)
) AS v(slug, title, excerpt, content, cover, cat, days)
WHERE EXISTS (SELECT 1 FROM author)
ON CONFLICT (slug) DO NOTHING;