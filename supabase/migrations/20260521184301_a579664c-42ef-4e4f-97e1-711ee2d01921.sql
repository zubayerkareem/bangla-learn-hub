
DO $$
DECLARE
  v_instructor uuid := '1f79f8a3-e1a9-4abc-8c43-3e04314d7fdd';
  v_cat_prog uuid; v_cat_design uuid; v_cat_biz uuid; v_cat_lang uuid; v_cat_pd uuid;
  v_section_id uuid;
  course_rec record;
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (v_instructor, 'instructor')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.categories (name, slug, description, sort_order) VALUES
    ('প্রোগ্রামিং', 'programming', 'সফটওয়্যার ডেভেলপমেন্ট ও কোডিং', 1),
    ('ডিজাইন', 'design', 'গ্রাফিক্স, UI/UX ও ভিজ্যুয়াল ডিজাইন', 2),
    ('ব্যবসা', 'business', 'উদ্যোক্তা, মার্কেটিং ও ফ্রিল্যান্সিং', 3),
    ('ভাষা', 'language', 'ইংরেজি ও অন্যান্য ভাষা শিক্ষা', 4),
    ('ব্যক্তিগত উন্নয়ন', 'personal-development', 'প্রোডাক্টিভিটি ও দক্ষতা বৃদ্ধি', 5);

  SELECT id INTO v_cat_prog FROM public.categories WHERE slug='programming';
  SELECT id INTO v_cat_design FROM public.categories WHERE slug='design';
  SELECT id INTO v_cat_biz FROM public.categories WHERE slug='business';
  SELECT id INTO v_cat_lang FROM public.categories WHERE slug='language';
  SELECT id INTO v_cat_pd FROM public.categories WHERE slug='personal-development';

  INSERT INTO public.courses (instructor_id, category_id, slug, title, subtitle, description, status, level, price, sale_price, duration_minutes, thumbnail_url, published_at) VALUES
    (v_instructor, v_cat_prog, 'web-development-bangla', 'বাংলায় ওয়েব ডেভেলপমেন্ট সম্পূর্ণ কোর্স', 'HTML, CSS, JavaScript থেকে React পর্যন্ত', 'একদম শুরু থেকে আধুনিক ওয়েব ডেভেলপমেন্ট শিখুন বাংলা ভাষায়। প্রজেক্ট-ভিত্তিক, ক্যারিয়ার-ফোকাসড।', 'published', 'beginner', 4500, 2999, 1800, 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800', now()),
    (v_instructor, v_cat_prog, 'python-data-science', 'পাইথন দিয়ে ডেটা সায়েন্স', 'NumPy, Pandas, Matplotlib ও Machine Learning', 'পাইথনের সাহায্যে ডেটা অ্যানালাইসিস ও মেশিন লার্নিং-এর জগতে প্রবেশ করুন।', 'published', 'intermediate', 5500, NULL, 1500, 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800', now()),
    (v_instructor, v_cat_design, 'ui-ux-figma', 'Figma দিয়ে UI/UX ডিজাইন', 'প্রফেশনাল ইন্টারফেস ডিজাইনের সম্পূর্ণ গাইড', 'মডার্ন ডিজাইন থিওরি, প্রোটোটাইপিং এবং ডিজাইন সিস্টেম তৈরি শিখুন।', 'published', 'beginner', 3500, 2499, 1200, 'https://images.unsplash.com/photo-1561070791-2526d30994b8?w=800', now()),
    (v_instructor, v_cat_biz, 'freelancing-mastery', 'ফ্রিল্যান্সিং মাস্টারক্লাস', 'Upwork, Fiverr-এ সফল ক্যারিয়ার গড়ুন', 'ক্লায়েন্ট খোঁজা, প্রপোজাল লেখা, পেমেন্ট ম্যানেজমেন্ট — সব শিখুন।', 'published', 'beginner', 2500, 1499, 900, 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800', now()),
    (v_instructor, v_cat_lang, 'english-spoken-bangla', 'স্পোকেন ইংলিশ ৩০ দিনে', 'বাংলায় শিখুন আত্মবিশ্বাসী ইংরেজি', 'প্রতিদিনের কথোপকথন থেকে অফিসের প্রেজেন্টেশন পর্যন্ত।', 'published', 'beginner', 1999, 999, 600, 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800', now()),
    (v_instructor, v_cat_pd, 'productivity-mindset', 'প্রোডাক্টিভিটি ও মাইন্ডসেট', 'সময় ব্যবস্থাপনা ও লক্ষ্য অর্জনের কৌশল', 'গভীর মনোযোগ, অভ্যাস গঠন ও ক্যারিয়ার গ্রোথের জন্য প্রমাণিত পদ্ধতি।', 'published', 'beginner', 1500, NULL, 480, 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800', now());

  FOR course_rec IN SELECT id FROM public.courses LOOP
    INSERT INTO public.course_sections (course_id, title, sort_order) VALUES (course_rec.id, 'পরিচিতি ও বেসিকস', 1) RETURNING id INTO v_section_id;
    INSERT INTO public.lessons (course_id, section_id, title, content, duration_seconds, sort_order, is_free_preview) VALUES
      (course_rec.id, v_section_id, 'স্বাগতম ও কোর্স ওভারভিউ', 'এই কোর্সে যা যা শিখবেন তার সম্পূর্ণ রোডম্যাপ।', 480, 1, true),
      (course_rec.id, v_section_id, 'প্রয়োজনীয় টুলস সেটআপ', 'কাজ শুরুর আগে যা যা ইনস্টল করতে হবে।', 720, 2, false),
      (course_rec.id, v_section_id, 'প্রথম প্রজেক্ট তৈরি', 'হাতে-কলমে প্রথম কাজ।', 900, 3, false);

    INSERT INTO public.course_sections (course_id, title, sort_order) VALUES (course_rec.id, 'গভীর বিষয়সমূহ', 2) RETURNING id INTO v_section_id;
    INSERT INTO public.lessons (course_id, section_id, title, content, duration_seconds, sort_order, is_free_preview) VALUES
      (course_rec.id, v_section_id, 'অ্যাডভান্সড কনসেপ্ট', 'মূল কনসেপ্ট গভীরভাবে বুঝুন।', 1200, 1, false),
      (course_rec.id, v_section_id, 'বাস্তব প্রজেক্ট', 'একটি পূর্ণাঙ্গ প্রজেক্ট তৈরি করুন।', 1800, 2, false),
      (course_rec.id, v_section_id, 'ক্যারিয়ার গাইডেন্স', 'পরবর্তী পদক্ষেপ ও ক্যারিয়ার পরামর্শ।', 600, 3, false);
  END LOOP;

  INSERT INTO public.usps (title, description, icon, sort_order) VALUES
    ('১০০% বাংলা ভাষায়', 'সব কোর্স ও সাপোর্ট মাতৃভাষায়', 'languages', 1),
    ('আজীবন অ্যাক্সেস', 'একবার কিনলে যেকোনো সময় দেখুন', 'infinity', 2),
    ('সার্টিফিকেট প্রদান', 'কোর্স শেষে যাচাইযোগ্য সার্টিফিকেট', 'award', 3),
    ('৩০ দিন রিফান্ড', 'সন্তুষ্ট না হলে পূর্ণ অর্থ ফেরত', 'shield-check', 4);

  INSERT INTO public.testimonials (author_name, author_role, body, rating, is_featured, sort_order) VALUES
    ('সাদিয়া আক্তার', 'ফ্রিল্যান্স ডেভেলপার', 'কোর্সটি আমার ক্যারিয়ার বদলে দিয়েছে। বাংলায় এত ভালো ব্যাখ্যা আগে পাইনি।', 5, true, 1),
    ('রাশেদুল ইসলাম', 'ছাত্র, ঢাকা বিশ্ববিদ্যালয়', 'প্রতিটি লেসন গোছানো, প্রজেক্টগুলো বাস্তবমুখী। সর্বোচ্চ রেটিং।', 5, true, 2),
    ('নুসরাত জাহান', 'গ্রাফিক ডিজাইনার', 'ইনস্ট্রাক্টরের ধৈর্য ও বোঝানোর ক্ষমতা অসাধারণ।', 5, true, 3),
    ('আরিফুর রহমান', 'উদ্যোক্তা', 'ব্যবসা শুরু করার আগে এই কোর্সটি না দেখলে অনেক ভুল করতাম।', 5, true, 4);

  INSERT INTO public.homepage_sections (section_key, title, payload, sort_order) VALUES
    ('hero', 'হিরো সেকশন', '{"badge":"বাংলা ভাষায় শেখার নতুন ঠিকানা","title":"জ্ঞান অর্জনের একটি নিখুঁত প্ল্যাটফর্ম","subtitle":"শ্রেষ্ঠ শিক্ষকদের কাছ থেকে শিখুন। নিজের গতিতে, যেকোনো সময়, যেকোনো জায়গায়।","ctaPrimary":"কোর্স দেখুন","ctaSecondary":"বিনামূল্যে শুরু করুন"}'::jsonb, 1),
    ('usps', 'কেন আমরা', '{"title":"কেন শিক্ষাপথ?","subtitle":"আমাদের প্ল্যাটফর্মের বিশেষত্ব"}'::jsonb, 2),
    ('featured-courses', 'জনপ্রিয় কোর্স', '{"title":"জনপ্রিয় কোর্সসমূহ","subtitle":"শিক্ষার্থীদের পছন্দের তালিকা","limit":6}'::jsonb, 3),
    ('testimonials', 'শিক্ষার্থীদের মতামত', '{"title":"শিক্ষার্থীরা যা বলছেন","subtitle":"হাজারো সফল গল্পের অংশ হোন"}'::jsonb, 4);
END $$;
