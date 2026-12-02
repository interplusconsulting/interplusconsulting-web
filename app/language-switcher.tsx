'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export const LANG_STORAGE_KEY = 'ip-lang';

const thToEn: Record<string, string> = {
  'คอร์สภาษาอังกฤษออนไลน์จาก Learning Plus by Kru Jew': 'Online English courses from Learning Plus by Kru Jew',
  'ข้อสอบเสมือนจริงจาก Learning Plus by Kru Jew': 'Practice exams from Learning Plus by Kru Jew',
  'คอร์สภาษาอังกฤษและข้อสอบเสมือนจริงจาก Learning Plus by Kru Jew สมัครแล้วเรียนและทำข้อสอบผ่านเว็บได้ทันที': 'Online English courses and practice exams from Learning Plus by Kru Jew — enrol and start right away.',
  'บริการ': 'Services', 'เกี่ยวกับเรา': 'About us', 'ขั้นตอน': 'Process', 'ปรึกษาฟรี': 'Free consultation', 'ปรึกษาฟรี ↗︎': 'Free consultation ↗︎',
  'เปิดประตูสู่': 'Open the door to', 'โอกาสใหม่': 'new opportunities', 'ทั่วโลก': 'around the world',
  'วางแผนการเรียน การทำงาน และการเดินทางต่างประเทศอย่างมั่นใจ ด้วยทีมที่ปรึกษาที่ดูแลคุณทุกขั้นตอน': 'Plan your study, career and international journey with confidence, supported by advisors at every step.',
  'เริ่มวางแผนกับเรา': 'Start planning with us', 'ดูบริการทั้งหมด': 'Explore all services', 'ปีแห่งประสบการณ์': 'years of experience', 'บริการหลักครบวงจร': 'complete core services', 'ดูแลแบบรายบุคคล': 'personal guidance',
  'เรื่องยาก เราช่วยให้ง่าย': 'We make complex journeys simple',
  'เรียนภาษาอังกฤษ　✦　เรียนต่อ UK　✦　ทำงานต่างประเทศ　✦　วีซ่าและการเดินทาง　✦　ทัวร์ส่วนตัว': 'English courses　✦　Study in the UK　✦　Work abroad　✦　Travel & visas　✦　Private tours',
  'ม.1 / ม.4 · TCAS · NETSAT · TGAT · A-Level': 'Grade 7 / Grade 10 · TCAS · NETSAT · TGAT · A-Level',
  'เรียนภาษาอังกฤษ': 'English courses', 'เรียนต่อประเทศอังกฤษ': 'Study in the UK', 'ทำงานต่างประเทศ': 'Work abroad', 'ท่องเที่ยวและวีซ่า': 'Travel & visa',
  'ทุกเป้าหมายของคุณ': 'Every goal can', 'ไปได้ไกลกว่าเดิม': 'go further',
  'บริการแบบ One-Stop Service ตั้งแต่ค้นหาเส้นทางที่ใช่ เตรียมเอกสาร จนถึงวันที่คุณออกเดินทาง': 'One-stop support from finding the right path and preparing documents to your departure day.',
  'Beginner ถึง Advanced พร้อมคอร์ส IELTS, TOEFL, CU-TEP, TU-GET, KEPT และ TCAS': 'Beginner to Advanced, including IELTS, TOEFL, CU-TEP, TU-GET, KEPT and TCAS preparation.',
  'Summer Course และหลักสูตรระยะสั้น-ยาว ตั้งแต่ 1 เดือนถึง 1 ปี': 'Summer courses and short- to long-term programs from one month to one year.',
  'Seasonal Work, Work & Travel และโอกาสทำงานสำหรับผู้มีทักษะ': 'Seasonal Work, Work & Travel and skilled employment opportunities.',
  'วางแผนการเดินทาง วีซ่า ตั๋วเครื่องบิน ทัวร์ส่วนตัว และไกด์': 'Travel planning, visas, flights, private tours and guide services.',
  'ดูรายละเอียด': 'View details', 'ดูรายละเอียด →': 'View details →', 'เลือกเพื่อดูตัวเลือก': 'Select to view options',
  'เรียนได้ทั้งตัวต่อตัว กลุ่มเล็ก ออนไลน์ ออนไซต์ และ Hybrid': 'Private, small-group, online, on-site and hybrid learning.',
  'เตรียมสอบ IELTS, TOEFL, CU-TEP, TU-GET, KEPT และ TCAS': 'Preparation for IELTS, TOEFL, CU-TEP, TU-GET, KEPT and TCAS.',
  'ปรับเนื้อหาและตารางเรียนตามระดับและเป้าหมายของผู้เรียน': 'Lessons and schedules tailored to each learner’s level and goals.',
  'ช่วยเลือกเมือง สถาบัน และหลักสูตรที่เหมาะสม': 'Choose the right city, institution and course.',
  'ดูแลขั้นตอนสมัครเรียน เอกสาร และการเตรียมตัวก่อนเดินทาง': 'Support with applications, documents and pre-departure preparation.',
  'มีทั้ง Summer Course และหลักสูตรระยะสั้นถึงระยะยาว': 'Summer courses and short- to long-term programs.',
  'แนะนำ Seasonal Work, Work & Travel และเส้นทางสำหรับผู้มีทักษะ': 'Guidance for Seasonal Work, Work & Travel and skilled pathways.',
  'ตรวจสอบคุณสมบัติและช่วยวางแผนเอกสารที่เกี่ยวข้อง': 'Eligibility checks and document planning.',
  'ให้คำแนะนำตามระยะเวลา งบประมาณ และเป้าหมายของผู้สมัคร': 'Advice tailored to timing, budget and applicant goals.',
  'บริการวางแผนและยื่นวีซ่าหลากหลายประเภท': 'Planning and application support for many visa types.',
  'ประสานงานตั๋วเครื่องบิน ทัวร์ส่วนตัว และไกด์': 'Coordination for flights, private tours and guides.',
  'ออกแบบแผนการเดินทางให้เหมาะกับเวลาและงบประมาณ': 'Travel plans tailored to your time and budget.',
  'ภาษาอังกฤษ': 'English that', 'ที่พาคุณไปถึง': 'takes you to', 'เป้าหมายจริง': 'your real goal',
  'เรียนตัวต่อตัว กลุ่มเล็ก ออนไลน์ ออนไซต์ หรือ Hybrid ปรับบทเรียนให้เหมาะกับระดับและเป้าหมายของผู้เรียน': 'Private, small-group, online, on-site or hybrid classes tailored to each learner’s level and goal.',
  'สอบถามคอร์สเรียน ↗︎': 'Ask about courses ↗︎',
  'เตรียมภาษาเพื่อเรียนต่อและทำงานต่างประเทศ': 'English preparation for overseas study and work',
  'คอร์สภาษาไทยสำหรับชาวต่างชาติ': 'Thai courses for international learners',
  'พร้อมใช้ชีวิตจริง': 'and experience life', 'ที่ Cambridge': 'in Cambridge',
  'สัมผัสบรรยากาศเมืองมหาวิทยาลัยชั้นนำ เรียนภาษา ทำกิจกรรม และพักกับ Host Family อย่างปลอดภัย': 'Study in a world-class university city, join activities and stay safely with a host family.',
  '2-3 สัปดาห์': '2-3 weeks', 'เรียน 30 ชั่วโมง': '30 study hours',
  '“เราไม่ได้พาไปแค่เรียนภาษา แต่พาไปค้นพบความมั่นใจและโลกใบใหม่”': '“We do more than teach English — we help you discover confidence and a new world.”',
  'เลือกเส้นทางที่เหมาะ': 'Choose the path that fits', 'กับจังหวะชีวิตคุณ': 'your stage of life',
  '3-6 เดือน': '3-6 months', '6 เดือน - 1 ปี': '6 months - 1 year', '1-2 ปี': '1-2 years',
  'โครงการทำงานตามฤดูกาล เปิดประสบการณ์ใหม่ในระยะเวลาที่พอดี': 'Seasonal work that opens new experiences within a practical timeframe.',
  'ทำงานและท่องเที่ยวต่างประเทศ พร้อมเติบโตทั้งทักษะและมุมมอง': 'Work and travel abroad while growing your skills and perspective.',
  'โอกาสระยะยาวสำหรับผู้มีทักษะ พร้อมคำแนะนำด้านเอกสารและสัญญา': 'Long-term opportunities for skilled workers, with document and contract guidance.',
  'เลือกแล้ว ✓': 'Selected ✓', 'เลือกโปรแกรมนี้': 'Select this program', 'สนใจโปรแกรมนี้': 'I’m interested',
  '4 ขั้นตอน': '4 simple steps', 'สู่เป้าหมายของคุณ': 'to your goal',
  'เรื่องต่างประเทศไม่จำเป็นต้องซับซ้อน เมื่อมีคนที่เข้าใจคอยเดินไปกับคุณ': 'Going abroad does not have to be complicated when the right team is beside you.',
  'คุยกับที่ปรึกษา': 'Talk to an advisor', 'เล่าเป้าหมาย งบประมาณ และช่วงเวลาที่ต้องการ': 'Share your goals, budget and preferred timing.',
  'ออกแบบแผนเฉพาะคุณ': 'Build your personal plan', 'ทีมงานคัดหลักสูตร โปรแกรม หรือเส้นทางที่เหมาะสม': 'We select the right course, program or pathway.',
  'เตรียมเอกสาร': 'Prepare documents', 'ดูแลใบสมัคร วีซ่า เอกสารรับรอง และการจองต่าง ๆ': 'We handle applications, visas, supporting documents and bookings.',
  'เดินทางอย่างมั่นใจ': 'Travel with confidence', 'มีทีมงานประสานงานและให้คำแนะนำตลอดทริป': 'Our team coordinates and supports you throughout the journey.',
  'คำแนะนำที่ดี': 'The right guidance', 'เปลี่ยนอนาคตได้': 'can change your future',
  'Inter Plus Consulting เชื่อว่าทุกคนมีเส้นทางที่เหมาะกับตัวเอง เราจึงเริ่มจากการฟัง ทำความเข้าใจ และวางแผนอย่างตรงจุด ไม่ขายฝัน แต่ช่วยให้คุณเห็นทางเลือกที่เป็นไปได้จริง': 'Inter Plus Consulting believes everyone has a path that suits them. We listen, understand and create realistic plans that turn possibilities into action.',
  'ทีมงานมีประสบการณ์และเข้าใจระบบต่างประเทศ': 'Experienced team with international-system knowledge',
  'ดูแลครบตั้งแต่เลือกโปรแกรมจนถึงวันเดินทาง': 'Complete support from program selection to departure',
  'ให้คำปรึกษาอย่างจริงใจและเหมาะกับแต่ละบุคคล': 'Honest, personal and practical advice',
  'สถาบันที่ร่วมงานกับเรา': 'Institutions we work with',

  // Online Courses & Exams section + Badges
  'เรียนออนไลน์': 'Learn online',
  'ได้ทุกที่ ทุกเวลา': 'anytime, anywhere',
  'คอร์สเรียน': 'Online courses',
  'ข้อสอบเสมือนจริง': 'Practice exams',
  'ดูคอร์สทั้งหมด →': 'View all courses →',
  'ดูข้อสอบทั้งหมด →': 'View all exams →',
  'รวมในคอร์ส': 'Included in course',
  'ฟรี': 'Free',
  'ขายดีที่สุด': 'Bestseller',
  'แนะนำ': 'Recommended',
  'มาใหม่': 'New',
  'โปรโมชั่น': 'Promo',
  'ลด': 'Save',

  // Announcements section, popup, detail dialog & expanded viewer
  'ข่าวสารและ': 'News and', 'ประกาศล่าสุด': 'latest announcements',
  'ติดตามโครงการ คอร์สเรียน และโอกาสใหม่จาก Inter Plus Consulting กดที่รูปเพื่อดูประกาศขนาดใหญ่': 'Follow the latest programs, courses and opportunities from Inter Plus Consulting. Select an image to view the full announcement.',
  'ติดตามโครงการ คอร์สเรียน และโอกาสใหม่จาก Inter Plus Consulting กดที่ประกาศเพื่อดูรายละเอียด': 'Follow the latest programs, courses and opportunities from Inter Plus Consulting. Select an announcement to view details.',
  'เปิดรับสมัครคอร์สเรียนภาษาอังกฤษที่ Cambridge': 'Applications open for an English course in Cambridge',
  'เรียนภาษา ทำกิจกรรม และสัมผัสประสบการณ์ใช้ชีวิตจริงในประเทศอังกฤษ พร้อมทีมดูแลตลอดการเดินทาง': 'Study English, join activities and experience life in the UK with support throughout the journey.',
  'วางแผนเรียนต่อต่างประเทศกับที่ปรึกษา': 'Plan your overseas study with an advisor',
  'เลือกประเทศ หลักสูตร และเส้นทางที่เหมาะกับเป้าหมาย พร้อมคำแนะนำด้านเอกสารและการเตรียมตัว': 'Choose the country, course and pathway that fit your goals, with document and preparation guidance.',
  'ขยายรูป ↗︎': 'Enlarge image ↗︎', 'ดูรายละเอียด ↗︎': 'View details ↗︎', 'กดรูปเพื่อขยาย ↗︎': 'Select image to enlarge ↗︎',
  'ประกาศล่าสุด · SUMMER UK COURSE': 'Latest announcement · SUMMER UK COURSE', 'ดูประกาศทั้งหมด ↓': 'View all announcements ↓',
  'แล้วพบกันกับโครงการที่จะถึงนี้': 'See you at our upcoming program',
  'โครงการและโอกาสใหม่กำลังจะเปิดตัวเร็ว ๆ นี้ ติดตามรายละเอียด กำหนดการ และการเปิดรับสมัครได้ที่ Inter Plus Consulting': 'New programs and opportunities are coming soon. Follow Inter Plus Consulting for details, schedules and application dates.',
  'ประกาศล่าสุด · COMING SOON': 'Latest announcement · COMING SOON',
  'ไปยังประกาศ ↓': 'Go to announcement ↓',
  'ดูประกาศทั้งหมด': 'View all announcements',
  'เลื่อนดูประกาศ': 'Browse announcements',
  'ประกาศ ·': 'Announcement ·',
  'ประกาศ': 'Announcement',
  'ยังไม่มีประกาศ': 'No announcements yet',
  'ซูม +': 'Zoom +',
  'พอดีจอ': 'Fit to screen',
  'ภาพโปรโมชัน': 'Promotion', 'แผนการเดินทาง': 'Itinerary',

  // Announcement 1: Nakhon Phanom – Laos (Thakhek)
  'PRIVATE TOUR · นครพนม–ท่าแขก': 'PRIVATE TOUR · NAKHON PHANOM–THAKHEK',
  'ทริปนครพนม–ลาว (ท่าแขก) 3 วัน 2 คืน': 'Nakhon Phanom–Laos (Thakhek): 3 days, 2 nights',
  'ไหว้พระธาตุพนม ข้ามโขงเที่ยวท่าแขกและท่าฝรั่ง เดินทางสบายด้วยรถตู้ Hyundai H-1 พร้อมอาหารตามแผนและทีมดูแล ราคา 7,000 บาท/ท่าน หรือจองคู่ 13,000 บาท': 'Visit Phra That Phanom, cross the Mekong to Thakhek and Tha Falang. Travel in a Hyundai H-1 with planned meals and team support. THB 7,000 per person or THB 13,000 for two.',
  'เที่ยวสบายกับครอบครัวและคนที่คุณรัก: ไหว้พระธาตุศักดิ์สิทธิ์ริมฝั่งโขงที่นครพนม แล้วข้ามไปสัมผัสธรรมชาติและบรรยากาศเมืองท่าแขก แขวงคำม่วน สปป.ลาว พร้อมเช็คอินท่าฝรั่ง': 'Enjoy a relaxed family trip: visit the sacred stupa by the Mekong in Nakhon Phanom, then discover Thakhek in Khammouane, Laos, including Tha Falang.',
  'ทริป 3 วัน 2 คืน เดินทางด้วยรถตู้พรีเมียม Hyundai H-1 รวมอาหารตามแผนการเดินทาง และมีทีมงานดูแลใกล้ชิดตลอดทริป': 'This 3-day, 2-night trip includes a premium Hyundai H-1 van, meals according to the itinerary and attentive support throughout.',
  'ราคา 7,000 บาทต่อท่าน หรือจองพร้อมกัน 2 ท่าน ราคา 13,000 บาท (เฉลี่ยท่านละ 6,500 บาท)': 'THB 7,000 per person, or THB 13,000 for two (THB 6,500 per person).',
  'สอบถามแผนการเดินทางและการจอง: 098-1045788 (ครูจิ๋ว) หรือ 091-7801023 (คุณจูเนียร์)': 'Itinerary and booking enquiries: 098-1045788 (Kru Jiw) or 091-7801023 (Khun Junior).',
  'ทริปสุดคุ้ม นครพนม–ลาว (ท่าแขก) 3 วัน 2 คืน เช็คอินท่าฝรั่ง นั่งรถตู้ VIP กินดี เที่ยวสบาย มีทีมงานดูแล เริ่มต้น 7,000 บาท/ท่าน หรือจองคู่ 13,000 บาท': 'Great-value Nakhon Phanom–Thakhek trip: 3 days, 2 nights. Visit Tha Falang, travel in a VIP van and enjoy included meals and team support. From THB 7,000 per person or THB 13,000 for two.',
  'เที่ยวสบาย เดินทางสบาย ไปกับทริป “นครพนม–ลาว (ท่าแขก)” 3 วัน 2 คืน ชวนครอบครัวและคนที่คุณรักมาร่วมเดินทางท่องเที่ยว พักผ่อนจิตใจ ไหว้พระธาตุศักดิ์สิทธิ์ริมฝั่งโขงที่นครพนม แล้วข้ามโขงไปสัมผัสบรรยากาศความสงบและธรรมชาติที่สมบูรณ์ของเมืองท่าแขก แขวงคำม่วน สปป.ลาว พร้อมไฮไลต์เช็คอินนอนแพริมน้ำใสสะอาดที่ “ท่าฝรั่ง”': 'Travel in comfort on our 3-day, 2-night Nakhon Phanom–Laos (Thakhek) trip. Bring family and loved ones to relax, visit the sacred stupa by the Mekong in Nakhon Phanom, then cross the river to enjoy the peaceful scenery of Thakhek, Khammouane, Laos. A highlight is an overnight stay on a raft at the clear waters of Tha Falang.',
  'ทริปนี้เราดูแลคุณอย่าง VIP': 'We take care of you like a VIP',
  '• นั่งรถตู้ระดับพรีเมียม Hyundai H-1 เบาะนุ่ม นั่งสบายตลอดการเดินทาง': '• Travel in a premium Hyundai H-1 van with comfortable seating throughout.',
  'นั่งรถตู้ระดับพรีเมียม Hyundai H-1 เบาะนุ่ม นั่งสบายตลอดการเดินทาง': 'Travel in a premium Hyundai H-1 van with comfortable seating throughout.',
  '• อิ่มอร่อยกับอาหารทุกมื้อตามแพลนทริป ไม่ต้องเลือกร้านเองให้ยุ่งยาก': '• Enjoy every meal included in the trip plan—no need to choose restaurants.',
  'อิ่มอร่อยกับอาหารทุกมื้อตามแพลนทริป ไม่ต้องเลือกร้านเองให้ยุ่งยาก': 'Enjoy every meal included in the trip plan—no need to choose restaurants.',
  '• ทีมงานมืออาชีพดูแลใกล้ชิด ใส่ใจในทุกรายละเอียดเพื่อความสุขของทุกคน': '• Our professional team takes care of every detail for your comfort.',
  'ทีมงานมืออาชีพดูแลใกล้ชิด ใส่ใจในทุกรายละเอียดเพื่อความสุขของทุกคน': 'Our professional team takes care of every detail for your comfort.',
  'ราคาพิเศษจองแพ็กคู่: เพียง 13,000 บาท / 2 ท่าน (จากปกติท่านละ 7,000 บาท เฉลี่ยคนละ 6,500 บาท)': 'Special pair booking: THB 13,000 for two (normally THB 7,000 per person; just THB 6,500 each).',
  'แพลนวันหยุดนี้ให้รางวัลตัวเองและคนข้าง ๆ ด้วยการออกไปเที่ยวด้วยกัน สร้างความทรงจำดี ๆ ร่วมกันนะคะ': 'Treat yourself and someone special to a relaxing holiday and create wonderful memories together.',
  'สนใจสอบถามรายละเอียดแพลนการเดินทางเพิ่มเติม โทร: 098-1045788 (ครูจิ๋ว) / 091-7801023 (คุณจูเนียร์)': 'For itinerary details or bookings, call 098-1045788 (Kru Jiw) or 091-7801023 (Khun Junior).',
  '#เที่ยวแบบครอบครัว #ทัวร์ทำบุญ #เที่ยวลาวกลาง #ท่าแขกคำม่วน #ท่าฝรั่งลาว #เช่ารถตู้พร้อมคนขับ #เที่ยวสนุกเดินทางสบาย #นครพนมเที่ยวไหนดี #สปปลาว': '#FamilyTravel #MeritMakingTrip #CentralLaos #Thakhek #ThaFalang #PrivateVan #NakhonPhanom #Laos',

  // Announcement 2: M.1–M.3 English Course
  'ENGLISH COURSE · ม.ต้น': 'ENGLISH COURSE · LOWER SECONDARY',
  'คอร์สภาษาอังกฤษ ม.1–ม.3 ภาคเรียนที่ 2/2569': 'English course for Grades 7–9, Semester 2/2026',
  'ปูพื้นฐานไวยากรณ์และโครงสร้างภาษา พร้อมเตรียมสอบเข้า ม.4 ห้องพิเศษและโครงการดัง รับจำนวนจำกัด 15 ที่นั่ง': 'Build a strong grammar foundation and prepare for competitive Grade 10 programs. Limited to 15 seats.',
  'คอร์สภาษาอังกฤษสำหรับนักเรียน ม.1–ม.3 ภาคเรียนที่ 2/2569 โดย Learning Plus by Kru Jew': 'English course for Grades 7–9 (Semester 2/2026) by Learning Plus by Kru Jew',
  '• ปูพื้นฐานไวยากรณ์และโครงสร้างภาษาให้แข็งแรง พร้อมก้าวเข้าสู่ระดับ Advanced': '• Build a strong grammar and language-structure foundation ready for Advanced level.',
  'ปูพื้นฐานไวยากรณ์และโครงสร้างภาษาให้แข็งแรง พร้อมก้าวเข้าสู่ระดับ Advanced': 'Build a strong grammar and language-structure foundation ready for Advanced level.',
  '• เตรียมสอบเข้า ม.4 ห้องพิเศษและโครงการดังของโรงเรียน': '• Prepare for Grade 10 entrance exams for gifted and special school programs.',
  'เตรียมสอบเข้า ม.4 ห้องพิเศษและโครงการดังของโรงเรียน': 'Prepare for Grade 10 entrance exams for gifted and special school programs.',
  'รับจำนวนจำกัดเพียง 15 ที่นั่ง': 'Limited to just 15 seats',
  'เรียนวันเสาร์และอาทิตย์ เวลา 10:30–12:00 น. เริ่ม 31 ตุลาคม ถึง 7 มีนาคม 2570': 'Classes on Saturdays and Sundays, 10:30–12:00, from 31 October 2026 to 7 March 2027.',
  'ติดต่อสอบถามหรือจองที่นั่ง: ครูจิ๋ว 098-104-5788 หรือสแกน QR Code บนภาพประกาศ': 'For enquiries or seat booking: Kru Jew 098-104-5788, or scan the QR code on the poster.',

  // Announcement 3: M.4–M.6 English Course
  'ENGLISH COURSE · ม.ปลาย': 'ENGLISH COURSE · UPPER SECONDARY',
  'คอร์สภาษาอังกฤษ ม.4–ม.6 ภาคเรียนที่ 2/2569': 'English course for Grades 10–12, Semester 2/2026',
  'ปรับพื้นฐานและเตรียมสอบมหาวิทยาลัย ครอบคลุม TOEFL ITP, IELTS, KEPT, CU-TEP, NETSAT, TGAT และ A-Level รับ 15 ที่นั่ง': 'Strengthen your foundation and prepare for university entrance exams, including TOEFL ITP, IELTS, KEPT, CU-TEP, NETSAT, TGAT and A-Level. Limited to 15 seats.',
  'คอร์สภาษาอังกฤษสำหรับนักเรียน ม.4–ม.6 ภาคเรียนที่ 2/2569 โดย Learning Plus by Kru Jew เน้นปรับพื้นฐานและเตรียมสอบเข้ามหาวิทยาลัย': 'English course for Grades 10–12 (Semester 2/2026) by Learning Plus by Kru Jew, focused on core skills and university entrance preparation.',
  '• TOEFL ITP: เพิ่มทักษะ Academic English': '• TOEFL ITP: Strengthen your Academic English skills.',
  'TOEFL ITP: เพิ่มทักษะ Academic English': 'TOEFL ITP: Strengthen your Academic English skills.',
  '• IELTS: ฝึกฟัง พูด อ่าน เขียนครบทุกพาร์ต': '• IELTS: Practise Listening, Speaking, Reading and Writing across all parts.',
  'IELTS: ฝึกฟัง พูด อ่าน เขียนครบทุกพาร์ต': 'IELTS: Practise Listening, Speaking, Reading and Writing across all parts.',
  '• KEPT: เน้น Grammar และ Vocabulary': '• KEPT: Focus on essential Grammar and Vocabulary.',
  'KEPT: เน้น Grammar และ Vocabulary': 'KEPT: Focus on essential Grammar and Vocabulary.',
  '• CU-TEP: เตรียมสอบ CU-TEP': '• CU-TEP: Targeted preparation for the CU-TEP exam.',
  'CU-TEP: เตรียมสอบ CU-TEP': 'CU-TEP: Targeted preparation for the CU-TEP exam.',
  '• NETSAT: เจาะลึกข้อสอบ NETSAT': '• NETSAT: In-depth practice for the NETSAT exam.',
  'NETSAT: เจาะลึกข้อสอบ NETSAT': 'NETSAT: In-depth practice for the NETSAT exam.',
  '• TGAT และ A-Level: เตรียมพร้อมสอบเข้ามหาวิทยาลัย': '• TGAT & A-Level: Comprehensive university entrance exam readiness.',
  'TGAT และ A-Level: เตรียมพร้อมสอบเข้ามหาวิทยาลัย': 'TGAT & A-Level: Comprehensive university entrance exam readiness.',
  'เริ่มเรียน 31 ตุลาคม 2569 ถึง 14 มีนาคม 2570 การันตี 50 ชั่วโมงขึ้นไป รับจำนวนจำกัด 15 ที่นั่ง': 'Runs from 31 October 2026 to 14 March 2027 — guaranteed 50+ hours, limited to 15 seats.',
  'ติดต่อสอบถามหรือจองที่เรียน: ครูจิ๋ว 098-104-5788, LINE @krujewenglish หรือสแกน QR Code บนภาพประกาศ': 'For enquiries or seat booking: Kru Jew 098-104-5788, LINE @krujewenglish, or scan the QR code on the poster.',

  // Announcement 4: Canterbury Summer UK 2027
  'ใช้ชีวิตแบบชาวลอนดอน เรียนภาษาอังกฤษที่ Canterbury': 'Live like a Londoner and study English in Canterbury',
  'แพ็กเกจ All-inclusive เรียน Speaking for IELTS 30 ชั่วโมง พร้อมที่พัก อาหาร กิจกรรม ทัศนศึกษา ตั๋วเครื่องบินและประกันการเดินทาง': 'An all-inclusive package with 30 hours of Speaking for IELTS, accommodation, meals, activities, excursions, flights and travel insurance.',
  'เรียนภาษาอังกฤษพร้อมสัมผัสชีวิตจริงในเมือง Canterbury ประเทศอังกฤษ กับ Learning Plus by Kru Jew และ Stafford House': 'Study English and experience real life in Canterbury, UK with Learning Plus by Kru Jew and Stafford House.',
  '• เรียนคอร์ส Speaking for IELTS 30 ชั่วโมง พร้อมใบรับรองจากสถาบัน': '• 30-hour Speaking for IELTS course with an official certificate.',
  'เรียนคอร์ส Speaking for IELTS 30 ชั่วโมง พร้อมใบรับรองจากสถาบัน': '30-hour Speaking for IELTS course with an official certificate.',
  '• พัก Residence Apartment ใจกลางเมือง ใกล้สถาบัน': '• Stay in a city-centre Residence Apartment close to the school.',
  'พัก Residence Apartment ใจกลางเมือง ใกล้สถาบัน': 'Stay in a city-centre Residence Apartment close to the school.',
  '• รวมอาหารและการเดินทางตามโปรแกรม': '• Meals and local transport included as specified in the itinerary.',
  'รวมอาหารและการเดินทางตามโปรแกรม': 'Meals and local transport included as specified in the itinerary.',
  '• ทัศนศึกษาและกิจกรรมใน London และ Canterbury': '• Guided excursions and cultural activities in London and Canterbury.',
  'ทัศนศึกษาและกิจกรรมใน London และ Canterbury': 'Guided excursions and cultural activities in London and Canterbury.',
  '• รวมตั๋วเครื่องบินไป–กลับ ค่าวีซ่า และประกันภัยการเดินทาง': '• Includes return flights, UK visa fee and travel insurance.',
  'รวมตั๋วเครื่องบินไป–กลับ ค่าวีซ่า และประกันภัยการเดินทาง': 'Includes return flights, UK visa fee and travel insurance.',
  'เดินทางวันที่ 17 เมษายน ถึง 1 พฤษภาคม 2570': 'Travel dates: 17 April – 1 May 2027.',
  'ราคาพิเศษ 169,000 บาท สมัครและจองคอร์สวันนี้รับส่วนลด 5,000 บาท ตามเงื่อนไขที่ระบุในภาพประกาศ': 'Special price: THB 169,000 — book today for a THB 5,000 discount (terms as shown on the poster).',
  'สอบถามข้อมูลเพิ่มเติมและจองสิทธิ์ได้กับ Learning Plus by Kru Jew': 'Contact Learning Plus by Kru Jew for full details and reservations.',

  // Announcement 5: Experience Life in Canterbury
  'สัมผัสชีวิตจริงและเรียนรู้ที่ Canterbury': 'Experience real life and learning in Canterbury',
  'เรียนภาษาอังกฤษผ่านประสบการณ์จริง พัก Residence Apartment ใจกลางเมือง พร้อมกิจกรรมและทัศนศึกษาที่ออกแบบให้เรียนรู้วัฒนธรรมอย่างเต็มที่': 'Learn English through real experiences, stay in a city-centre residence and enjoy activities and excursions designed for cultural immersion.',
  'Experience Life in Canterbury: เรียนภาษาอังกฤษผ่านประสบการณ์จริง พร้อมใช้ชีวิตในเมืองแคนเทอร์เบอรี ประเทศอังกฤษ': 'Experience Life in Canterbury: learn English through real-world immersion while living in historic Canterbury, UK.',
  '• พัก Residence Apartment ใจกลางเมืองแคนเทอร์เบอรี และเรียนรู้วิถีชีวิตแบบคนท้องถิ่น': '• Stay in a central Canterbury Residence Apartment and live like a local.',
  'พัก Residence Apartment ใจกลางเมืองแคนเทอร์เบอรี และเรียนรู้วิถีชีวิตแบบคนท้องถิ่น': 'Stay in a central Canterbury Residence Apartment and live like a local.',
  '• Intensive IELTS Course ฝึกทักษะการสื่อสารและการพูดภาษาอังกฤษอย่างเต็มที่': '• Intensive IELTS Course focused on confident English communication and speaking.',
  'Intensive IELTS Course ฝึกทักษะการสื่อสารและการพูดภาษาอังกฤษอย่างเต็มที่': 'Intensive IELTS Course focused on confident English communication and speaking.',
  '• All-inclusive Living รวมที่พัก อาหาร และการดูแลระหว่างการเดินทางตามโปรแกรม': '• All-inclusive Living with accommodation, meals and full trip supervision.',
  'All-inclusive Living รวมที่พัก อาหาร และการดูแลระหว่างการเดินทางตามโปรแกรม': 'All-inclusive Living with accommodation, meals and full trip supervision.',
  '• กิจกรรมและทัศนศึกษาใน London และ Canterbury เพื่อเรียนรู้วัฒนธรรมจากประสบการณ์จริง': '• Cultural activities and excursions across London and Canterbury.',
  'กิจกรรมและทัศนศึกษาใน London และ Canterbury เพื่อเรียนรู้วัฒนธรรมจากประสบการณ์จริง': 'Cultural activities and excursions across London and Canterbury.',
  'ติดต่อสอบถาม: +66 98104 5788 หรือ interplus4consulting@gmail.com': 'Enquiries: +66 98104 5788 or interplus4consulting@gmail.com',

  // Announcement 6: Canterbury UK 2027 Payment Plan
  'แผนการชำระเงินโปรแกรม Canterbury UK 2027': 'Canterbury UK 2027 payment plan',
  'ราคาพิเศษ 164,000 บาทเมื่อจองล่วงหน้า แบ่งชำระ 3 งวด รวมวีซ่า ที่พัก คอร์สเรียน อาหาร ประกัน และทริปท่องเที่ยว': 'Early-booking price of THB 164,000, payable in three instalments and including visa, accommodation, course, meals, insurance and excursions.',
  'แผนการชำระเงินโปรแกรมเรียน Summer อังกฤษ 2027: Education Plan Canterbury UK 2027': 'Summer UK 2027 instalment schedule: Education Plan Canterbury UK 2027',
  'ราคาพิเศษ 164,000 บาท ลด 5,000 บาทเมื่อจองล่วงหน้าตามเงื่อนไขในภาพประกาศ': 'Special early-bird price: THB 164,000 (save THB 5,000 when booking early under poster terms).',
  '• งวดที่ 1 วันจองคอร์ส: 30% จำนวน 50,700 บาท จองก่อนสิ้นเดือนธันวาคมรับสิทธิ์ส่วนลด 5,000 บาท': '• Instalment 1 (upon booking): 30% — THB 50,700 (book before the end of December for a THB 5,000 discount).',
  'งวดที่ 1 วันจองคอร์ส: 30% จำนวน 50,700 บาท จองก่อนสิ้นเดือนธันวาคมรับสิทธิ์ส่วนลด 5,000 บาท': 'Instalment 1 (upon booking): 30% — THB 50,700 (book before the end of December for a THB 5,000 discount).',
  '• งวดที่ 2 สิ้นเดือนมกราคม 2027: 30% จำนวน 50,700 บาท': '• Instalment 2 (end of January 2027): 30% — THB 50,700.',
  'งวดที่ 2 สิ้นเดือนมกราคม 2027: 30% จำนวน 50,700 บาท': 'Instalment 2 (end of January 2027): 30% — THB 50,700.',
  '• งวดที่ 3 สิ้นเดือนกุมภาพันธ์ 2027: 40% จำนวน 67,600 บาท': '• Instalment 3 (end of February 2027): 40% — THB 67,600.',
  'งวดที่ 3 สิ้นเดือนกุมภาพันธ์ 2027: 40% จำนวน 67,600 บาท': 'Instalment 3 (end of February 2027): 40% — THB 67,600.',
  'รวมตั๋วเครื่องบิน วีซ่า ที่พัก คอร์สเรียน อาหาร ประกัน และทริปท่องเที่ยวตามรายละเอียดในภาพประกาศ': 'Includes flights, visa, accommodation, tuition, meals, insurance and excursions as detailed on the poster.',

  // Gallery
  'ภาพบรรยากาศ': 'Our atmosphere',
  'บรรยากาศการเรียนและกิจกรรมที่ช่วยเปิดโลกใหม่ให้ผู้เรียนของเรา': 'Learning and activity moments that open new worlds for our students.',
  'ครูผู้สอน': 'Our teacher', 'บรรยากาศการเรียน': 'Learning atmosphere', 'กิจกรรมของผู้เรียน': 'Student activities',
  'ประสบการณ์ต่างประเทศ': 'Overseas experience', 'ทัศนศึกษา': 'Field trips', 'ใช้ชีวิตจริงในต่างประเทศ': 'Real life abroad',
  'ขยาย ↗︎': 'Enlarge ↗︎',

  // Reviews & Blog
  'เสียงจากผู้ใช้บริการ': 'What our clients say',
  'ดูรีวิวทั้งหมดบน Google Maps ↗︎': 'See all reviews on Google Maps ↗︎',
  'วันนี้': 'Today',
  'ผู้ใช้ Google': 'Google user',
  'บทความและข่าวสาร': 'Articles & news',
  'เทคนิคการสอบ ประสบการณ์ทำงานต่างประเทศ และรีวิวการเดินทาง': 'Exam tips, overseas work stories and travel experiences.',
  'ยังไม่มีบทความ': 'No articles yet',
  'ติดตามบทความใหม่เร็ว ๆ นี้': 'New articles are coming soon.',
  'อ่านต่อ →': 'Read more →',
  'ไม่พบบทความ': 'Article not found',
  'ดูบทความทั้งหมด': 'View all articles',
  '← บทความทั้งหมด': '← All articles',
  'สนใจเรียนหรือวางแผนไปต่างประเทศ?': 'Interested in studying or planning a trip abroad?',
  'ปรึกษาทีม Inter Plus Consulting ได้ฟรี': 'Get a free consultation with Inter Plus Consulting.',

  // Contact, Form Validation & Footer
  'พร้อมออกเดินทาง': 'Ready to travel', 'แบบไม่ต้องกังวล?': 'without the worry?',
  'วีซ่าทุกประเภท': 'All visa types', 'ตั๋วเครื่องบิน': 'Flight booking', 'ทัวร์ส่วนตัว': 'Private tours',
  'เริ่มต้นบทใหม่': 'Start your next', 'ของคุณวันนี้': 'chapter today',
  'บอกเราว่าคุณสนใจอะไร ทีมที่ปรึกษาจะติดต่อกลับเพื่อช่วยวางแผนเบื้องต้นโดยไม่มีค่าใช้จ่าย': 'Tell us what interests you. An advisor will contact you for a free initial consultation.',
  'ครูจิว': 'Kru Jew', 'พี่ลิต้า': 'P’Lita',
  'ชื่อ-นามสกุล': 'Full name', 'เบอร์โทร': 'Phone number', 'อีเมล': 'Email',
  'บริการที่สนใจ': 'Service of interest', 'เลือกบริการ': 'Choose a service',
  'แผนที่คุณให้ความสนใจ': 'Plan you are interested in', 'ส่งข้อมูลให้ที่ปรึกษา ↗︎': 'Send to an advisor ↗︎',
  'ติดต่อเรา': 'Contact us', 'โทรศัพท์ • ครูจิว': 'Phone • Kru Jew', 'โทรศัพท์ • พี่ลิต้า': 'Phone • P’Lita',
  'โทรออก ↗︎': 'Call ↗︎', 'ส่งอีเมล ↗︎': 'Send email ↗︎', 'ติดต่อผ่าน LINE': 'Contact us on LINE',
  'ติดตามบน Facebook': 'Follow us on Facebook', 'แผนที่และที่ตั้ง': 'Map & location',
  'Learning Plus By Kru Jew เลขที่ 130 ซอย 1 ตำบลสำราญ อำเภอเมืองยโสธร จังหวัดยโสธร 35000': 'Learning Plus By Kru Jew, 130 Soi 1, Samran, Mueang Yasothon, Yasothon 35000',
  'เปิดใน Google Maps ↗︎': 'Open in Google Maps ↗︎',
  'สแกนเพื่อเพิ่มเพื่อน': 'Scan to add us on LINE',
  'สแกน QR Code หรือกดปุ่มด้านล่างเพื่อติดต่อ Inter Plus Consulting ผ่าน LINE': 'Scan the QR code or use the button below to contact Inter Plus Consulting on LINE.',
  'ติดต่อผ่าน LINE ↗︎': 'Contact us on LINE ↗︎',
  'แปลและรับรองเอกสาร · ประกันการเดินทาง · จองที่พักและหอพักนักเรียน': 'Document translation · Travel insurance · Accommodation & student housing',
  'เมนู': 'Menu', 'คอร์สออนไลน์ / เข้าสู่ระบบ': 'Online courses / Log in', 'แผนที่': 'Map',
  'ส่งข้อมูลเรียบร้อยแล้ว': 'Your message has been sent', 'ส่งข้อมูลอีกครั้ง': 'Send another message', 'กำลังส่ง…': 'Sending…',
  'ข้อมูลของคุณใช้เพื่อติดต่อกลับเรื่องบริการที่สนใจเท่านั้น': 'Your details are only used to contact you about the service you chose.',
  'กรุณากรอกชื่อ-นามสกุล': 'Please enter your full name',
  'ชื่อต้องไม่มีตัวเลข': 'Name cannot contain numbers',
  'ชื่อ-นามสกุลสั้นเกินไป': 'Full name is too short',
  'ชื่อ-นามสกุลต้องไม่เกิน 120 ตัวอักษร': 'Full name must be 120 characters or fewer',
  'ชื่อ-นามสกุลต้องไม่มีตัวเลข': 'Full name cannot contain numbers',
  'กรุณากรอกทั้งชื่อและนามสกุล โดยเว้นวรรคระหว่างกัน': 'Please enter both first and last name separated by a space',
  'กรุณากรอกเบอร์โทรศัพท์': 'Please enter your phone number',
  'เบอร์โทรต้องขึ้นต้นด้วย 0': 'Phone number must start with 0',
  'เบอร์มือถือต้องขึ้นต้นด้วย 06, 08 หรือ 09': 'Mobile number must start with 06, 08 or 09',
  'เบอร์โทรไม่ถูกต้อง': 'Invalid phone number',
  'กรุณากรอกอีเมล': 'Please enter your email',
  'อีเมลต้องไม่มีช่องว่าง': 'Email cannot contain spaces',
  'อีเมลต้องมีเครื่องหมาย @': 'Email must include @',
  'อีเมลยาวเกินไป': 'Email is too long',
  'อีเมลต้องไม่มีจุดติดกันสองตัว': 'Email cannot contain consecutive dots',
  'อีเมลต้องเป็นตัวอักษรภาษาอังกฤษเท่านั้น': 'Email must use English characters only',
  'รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com': 'Invalid email format, e.g. name@example.com',
  'กรุณาเลือกบริการที่สนใจ': 'Please choose a service of interest',
  'มีการส่งข้อมูลบ่อยเกินไป กรุณารอสักครู่ หรือติดต่อทางโทรศัพท์/LINE': 'Too many submissions. Please wait a moment or contact us by phone/LINE.',
  'ส่งข้อมูลไม่สำเร็จ กรุณาลองใหม่ หรือติดต่อทางโทรศัพท์/LINE': 'Could not send your message. Please try again or contact us by phone/LINE.',

  // Service pages & FAQ
  'หน้าแรก': 'Home', 'ดูบริการอื่น': 'See other services', 'บริการอื่นของเรา': 'Our other services', 'รูปแบบการเรียน': 'Learning formats',
  'เลือกรูปแบบที่เหมาะกับตารางชีวิตและสไตล์การเรียนของคุณ': 'Choose the format that fits your schedule and learning style.',
  'ตัวต่อตัว': 'Private lessons', 'ปรับเนื้อหาและจังหวะตามผู้เรียนคนเดียว': 'Content and pace tailored to one learner.',
  'กลุ่มเล็ก': 'Small groups', 'เรียนกับเพื่อนในระดับใกล้กัน ฝึกสื่อสารได้มากขึ้น': 'Learn with peers at a similar level and practise speaking more.',
  'ออนไลน์': 'Online', 'เรียนจากที่ไหนก็ได้ผ่านวิดีโอคอล': 'Learn from anywhere via video call.',
  'ออนไซต์ / Hybrid': 'On-site / Hybrid', 'เรียนที่สถาบันในยโสธร หรือผสมกับออนไลน์': 'Study at our Yasothon centre, or mix with online lessons.',
  'เลือกโปรแกรมที่สนใจ ระบบจะกรอกข้อมูลในฟอร์มด้านล่างให้อัตโนมัติ': 'Choose a program and we will fill in the form below for you.',
  'คอร์สภาษาอังกฤษตั้งแต่ Beginner ถึง Advanced สำหรับนักเรียน ม.ต้น ม.ปลาย และบุคคลทั่วไป ทั้งเตรียมสอบและใช้งานจริง': 'English courses from Beginner to Advanced for secondary students and adults, for exams and real-life use.',
  'Summer Course 2-3 สัปดาห์ คอร์สภาษาระยะสั้นถึงระยะยาว และคอร์สพัฒนาทักษะเฉพาะทางในประเทศอังกฤษ': '2-3 week summer courses, short- to long-term language courses and specialised skill courses in the UK.',
  'Seasonal Work 3-6 เดือน, Work & Travel 6 เดือน - 1 ปี และ Skilled Work สัญญาจ้าง 1-2 ปี พร้อมคำแนะนำด้านเอกสาร': 'Seasonal Work (3-6 months), Work & Travel (6 months - 1 year) and Skilled Work (1-2 year contracts), with document guidance.',
  'ทัวร์ส่วนตัวต่างประเทศและในประเทศ ทำวีซ่า จองตั๋วเครื่องบิน รถพร้อมคนขับและไกด์ รวมถึงบริการเสริมแปลเอกสาร ประกัน และที่พัก': 'Private tours abroad and in Thailand, visas, flights, drivers and guides, plus document translation, insurance and accommodation.',
  'เข้าสู่ระบบ': 'Log in', 'หลังบ้าน': 'Admin', 'คอร์สของฉัน': 'My courses', 'บทความ': 'Articles', 'เข้าสู่ระบบ / คอร์สออนไลน์': 'Log in / Online courses',
  'ท่องเที่ยว': 'Travel', 'คำถามที่พบบ่อย': 'FAQ', 'บริการอื่นๆ': 'Other services',
  'สนใจโปรแกรมนี้ ↗︎': 'I’m interested ↗︎', 'สอบถามบริการ ↗︎': 'Ask about this service ↗︎', 'แชทผ่าน LINE': 'Chat on LINE',
  'ม.ต้น': 'Lower secondary', 'ม.ปลาย': 'Upper secondary', 'บุคคลทั่วไป': 'Adult learners',
  'เลือกโปรแกรมเรียนในอังกฤษ': 'Choose your UK program', '1-3 เดือน / 6 เดือน - 1 ปี': '1-3 months / 6 months - 1 year',
  'โปรแกรมซัมเมอร์ระยะสั้น ไปได้ทั้งแบบเดี่ยวและแบบกลุ่ม เรียนภาษาพร้อมทำกิจกรรมและทัศนศึกษา': 'A short summer program for individuals or groups, combining English classes with activities and excursions.',
  'คอร์สเรียนภาษาระยะสั้นถึงระยะยาวแบบเรียนเดี่ยว เลือกระยะเวลาได้ตามความต้องการ': 'Individual short- to long-term language courses with a duration that suits you.',
  'คอร์สพัฒนาทักษะเฉพาะทางในประเทศอังกฤษ สำหรับผู้ที่ต้องการต่อยอดความรู้และประสบการณ์': 'Specialized skill-development courses in the UK for those who want to build on their knowledge and experience.',
  'วางแผนทริป ทำวีซ่า จองตั๋ว ไปจนถึงรถและไกด์ ทั้งต่างประเทศและในประเทศไทย': 'Trip planning, visas, flights, transport and guides — overseas and across Thailand.',
  'การเดินทางต่างประเทศ': 'International travel', 'การท่องเที่ยวในประเทศ': 'Domestic travel',
  'จัดทัวร์กลุ่มส่วนตัวต่างประเทศ พร้อมทีมงานให้คำปรึกษาตลอดทริป': 'Private group tours abroad, with our team supporting you throughout the trip.',
  'บริการวางแผนการเดินทาง และรับทำวีซ่าทุกประเภท': 'Travel planning and applications for all visa types.',
  'บริการจองตั๋วเครื่องบินครอบคลุมทุกเส้นทางทั่วโลก': 'Flight bookings for routes all over the world.',
  'รับจัดทัวร์ในประเทศแบบ Solo และ Group ส่วนตัว': 'Private solo and group tours within Thailand.',
  'บริการรถนำเที่ยวพร้อมคนขับ และไกด์นำเที่ยวครอบคลุมทุกจังหวัดในประเทศไทย': 'Vehicles with drivers and tour guides covering every province in Thailand.',
  'บริการเสริม': 'Additional services', 'ครบจบในที่เดียว': 'all in one place',
  'ดูแลรายละเอียดที่มักถูกมองข้าม เพื่อให้การเรียน การทำงาน และการเดินทางของคุณราบรื่นขึ้น': 'We take care of the details that are easy to miss, so your study, work and travel go smoothly.',
  'แปลและรับรองเอกสาร': 'Document translation & certification', 'สำหรับการยื่นวีซ่า สมัครเรียน หรือสมัครงานต่างประเทศ': 'For visa, study and overseas job applications.',
  'ประกันการเดินทาง': 'Travel insurance', 'ประกันเดินทางต่างประเทศ และประกันสุขภาพสำหรับนักเรียน': 'International travel insurance and student health insurance.',
  'จองที่พักและหอพักนักเรียน': 'Accommodation & student housing', 'ช่วยหาที่พักที่ปลอดภัย ใกล้มหาวิทยาลัยหรือสถานที่ทำงาน': 'Help finding safe accommodation near your university or workplace.',
  'คำถาม': 'Frequently asked', 'ที่พบบ่อย': 'questions',
  'ไม่เจอคำตอบที่ต้องการ? ทักมาคุยกับทีมที่ปรึกษาได้เลย': 'Can’t find your answer? Talk to our advisors.',
  'ถามทีมที่ปรึกษา ↗︎': 'Ask an advisor ↗︎',
  'ปรึกษาครั้งแรกมีค่าใช้จ่ายไหม?': 'Is the first consultation free?',
  'ไม่มีค่าใช้จ่าย ทีมที่ปรึกษาจะคุยเรื่องเป้าหมาย งบประมาณ และช่วงเวลาที่ต้องการ เพื่อช่วยวางแผนเบื้องต้นให้ก่อน': 'Yes. Our advisors will discuss your goals, budget and timing to help you build an initial plan.',
  'เรียนภาษาอังกฤษกับ Learning Plus ได้ตั้งแต่ระดับไหน?': 'What levels does Learning Plus teach?',
  'รับตั้งแต่ระดับ Beginner ถึง Advanced ทั้งนักเรียน ม.ต้น ม.ปลาย และบุคคลทั่วไป เลือกเรียนได้ทั้งตัวต่อตัว กลุ่มเล็ก ออนไลน์ ออนไซต์ หรือไฮบริด': 'Beginner to Advanced, for lower and upper secondary students and adults. Choose private, small-group, online, on-site or hybrid classes.',
  'Summer UK Course ใช้เวลากี่สัปดาห์ ไปคนเดียวได้ไหม?': 'How long is the Summer UK Course, and can I join alone?',
  'โปรแกรมซัมเมอร์ใช้เวลาประมาณ 2-3 สัปดาห์ สมัครได้ทั้งแบบเดี่ยวและแบบกลุ่ม': 'The summer program runs for about 2-3 weeks, and you can join individually or as a group.',
  'โครงการทำงานต่างประเทศมีระยะเวลาเท่าไร?': 'How long are the work-abroad programs?',
  'Seasonal Work ประมาณ 3-6 เดือน, Work & Travel ประมาณ 6 เดือน - 1 ปี และ Skilled Work สัญญาจ้างระยะยาว 1-2 ปี': 'Seasonal Work is about 3-6 months, Work & Travel about 6 months to 1 year, and Skilled Work offers 1-2 year contracts.',
  'ยื่นวีซ่าต้องใช้เอกสารอะไรบ้าง?': 'What documents do I need for a visa?',
  'เอกสารขึ้นอยู่กับประเทศและประเภทวีซ่า หลังจากปรึกษา ทีมงานจะแจ้งรายการเอกสารที่ต้องเตรียมและช่วยตรวจสอบก่อนยื่น': 'It depends on the country and visa type. After your consultation, our team will give you a document checklist and review everything before you apply.',
  'นอกจากเรียนและเดินทาง มีบริการอะไรอีกบ้าง?': 'What other services do you offer?',
  'มีบริการแปลและรับรองเอกสาร ประกันการเดินทางและประกันสุขภาพนักเรียน รวมถึงช่วยจองที่พักหรือหอพักนักเรียน': 'We offer document translation and certification, travel and student health insurance, and help booking accommodation or student housing.',
};

const attrThToEn: Record<string, string> = {
  'กรอกชื่อของคุณ': 'Enter your name',
  '08x-xxx-xxxx': 'Phone number',
  'you@email.com': 'you@email.com',
  'อยากไปประเทศไหน หรือมีคำถามอะไรเพิ่มเติม': 'Which country interests you, or what would you like to ask?',
  'หน้าแรก': 'Home',
  'เมนูหลัก': 'Main menu',
  'เลือกภาษา': 'Choose language',
  'เปิดเมนู': 'Open menu',
  'ปิดเมนู': 'Close menu',
  'เมนูมือถือ': 'Mobile menu',
  'ตำแหน่งหน้า': 'Breadcrumb',
  'ช่องทางติดต่อด่วน': 'Quick contact',
  'เลื่อนกลับขึ้นด้านบน': 'Scroll back to top',
  'กลับขึ้นด้านบน': 'Back to top',
  'เลื่อนดูประกาศ': 'Browse announcements',
  'ดูประกาศก่อนหน้า': 'Previous announcement',
  'ดูประกาศถัดไป': 'Next announcement',
  'ปิดประกาศ': 'Close announcement',
  'ไปยังประกาศ': 'Go to announcement',
  'ดูรายละเอียดประกาศ': 'View announcement details',
  'เลือกประกาศ': 'Select announcement',
  'ประกาศก่อนหน้า': 'Previous slide',
  'ประกาศถัดไป': 'Next slide',
  'ปิดรายละเอียดประกาศ': 'Close announcement details',
  'คลิกเพื่อขยายรูป': 'Click to enlarge image',
  'ภาพประกาศและแผนการเดินทาง': 'Promotion & itinerary tabs',
  'ปิดรูปขนาดใหญ่': 'Close enlarged image',
  'คลิกเพื่อย่อให้พอดีจอ': 'Click to fit to screen',
  'คลิกเพื่อซูมดูรายละเอียด': 'Click to zoom in',
  'รูปก่อนหน้า': 'Previous image',
  'รูปถัดไป': 'Next image',
  'ตัวอย่างภาพขนาดใหญ่': 'Image lightbox',
  'ปิดรูปตัวอย่าง': 'Close image preview',
  'ภาพก่อนหน้า': 'Previous photo',
  'ภาพถัดไป': 'Next photo',
  'ปิด QR Code LINE': 'Close LINE QR code',
  'QR Code สำหรับติดต่อ Inter Plus Consulting ผ่าน LINE': 'QR code to contact Inter Plus Consulting on LINE',
  'แผนที่ Learning Plus By Kru Jew / Map': 'Map of Learning Plus By Kru Jew',
  'ที่ปรึกษา Inter Plus กำลังวางแผนการศึกษาต่อต่างประเทศกับผู้เรียน': 'Inter Plus advisor planning overseas study with a student',
  'ครูผู้สอน Inter Plus Consulting': 'Inter Plus Consulting instructor',
  'บรรยากาศภายในห้องเรียน': 'Classroom learning atmosphere',
  'บรรยากาศกิจกรรมกลุ่มของผู้เรียน': 'Student group activities',
  'บรรยากาศการเดินทางและกิจกรรมต่างประเทศ': 'International travel and student activities',
  'ทัศนศึกษาที่ศาลาว่าการเมืองในต่างประเทศ': 'Student field trip abroad',
  'ใช้ชีวิตและเดินทางด้วยรถสาธารณะในต่างประเทศ': 'Everyday life and public transport abroad',
  'ธงสหราชอาณาจักรและหอนาฬิกาบิ๊กเบน': 'UK flag and Big Ben clock tower',
  'กำลังเข้าสู่เว็บไซต์': 'Loading website',
};

const titleThToEn: Record<string, string> = {
  'Inter Plus Consulting | เรียน ทำงาน และเดินทางต่างประเทศ': 'Inter Plus Consulting | Study, Work & Travel Abroad',
  'เรียนภาษาอังกฤษ | Inter Plus Consulting': 'English Courses | Inter Plus Consulting',
  'เรียนต่อประเทศอังกฤษ | Inter Plus Consulting': 'Study in the UK | Inter Plus Consulting',
  'ทำงานต่างประเทศ | Inter Plus Consulting': 'Work Abroad | Inter Plus Consulting',
  'ท่องเที่ยวและวีซ่า | Inter Plus Consulting': 'Travel & Visa | Inter Plus Consulting',
  'บทความ | Inter Plus Consulting': 'Articles | Inter Plus Consulting',
};

const enToTh = Object.fromEntries(Object.entries(thToEn).map(([th, en]) => [en, th]));
const attrEnToTh = Object.fromEntries(Object.entries(attrThToEn).map(([th, en]) => [en, th]));
const titleEnToTh = Object.fromEntries(Object.entries(titleThToEn).map(([th, en]) => [en, th]));

const THAI_RE = /[\u0E00-\u0E7F]/;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA']);

/** Translates dynamic strings with numbers/units (prices, exam counts, review ages, dynamic validation). */
function translateDynamicThToEn(text: string): string {
  let out = text;
  out = out.replace(/^\[ทดสอบ\]\s*ไวยากรณ์ Present Perfect$/, '[Test] Present Perfect Grammar');
  out = out.replace(/^\[ทดสอบ\]\s*/g, '[Test] ');
  out = out.replace(/เบอร์มือถือต้องมี 10 หลัก \(ตอนนี้ (\d+) หลัก\)/g, 'Mobile number must be 10 digits (currently $1)');
  out = out.replace(/หมายถึง @([^\s?]+) หรือเปล่า\? กรุณาตรวจสอบอีเมลอีกครั้ง/g, 'Did you mean @$1? Please check your email again.');
  out = out.replace(/จาก\s*([\d,]+)\s*รีวิวบน\s*Google\s*↗︎/g, 'From $1 reviews on Google ↗︎');
  out = out.replace(/รีวิวบน\s+Google\s*↗︎/g, 'reviews on Google ↗︎');
  out = out.replace(/รีวิวบน\s+([^\s·]+)/g, 'Review on $1');
  out = out.replace(/(\d+)\s*วันที่แล้ว/g, (_, n: string) => `${n} ${Number(n) === 1 ? 'day' : 'days'} ago`);
  out = out.replace(/(\d+)\s*สัปดาห์ที่แล้ว/g, (_, n: string) => `${n} ${Number(n) === 1 ? 'week' : 'weeks'} ago`);
  out = out.replace(/(\d+)\s*เดือนที่แล้ว/g, (_, n: string) => `${n} ${Number(n) === 1 ? 'month' : 'months'} ago`);
  out = out.replace(/(\d+)\s*ปีที่แล้ว/g, (_, n: string) => `${n} ${Number(n) === 1 ? 'year' : 'years'} ago`);
  out = out.replace(/ลด\s*(\d+)%/g, 'Save $1%');
  out = out.replace(/([\d,]+(?:\.\d+)?)\s*บาท/g, 'THB $1');
  out = out.replace(/(\d+)\s*ข้อ/g, (_, n: string) => `${n} ${Number(n) === 1 ? 'question' : 'questions'}`);
  out = out.replace(/(\d+)\s*นาที/g, '$1 min');
  out = out.replace(/^จาก$/g, 'From');
  return out;
}

function translateDynamicEnToTh(text: string): string {
  let out = text;
  out = out.replace(/^\[Test\]\s*Present Perfect Grammar$/, '[ทดสอบ] ไวยากรณ์ Present Perfect');
  out = out.replace(/^\[Test\]\s*/g, '[ทดสอบ] ');
  out = out.replace(/Mobile number must be 10 digits \(currently (\d+)\)/g, 'เบอร์มือถือต้องมี 10 หลัก (ตอนนี้ $1 หลัก)');
  out = out.replace(/Did you mean @([^\s?]+)\? Please check your email again\./g, 'หมายถึง @$1 หรือเปล่า? กรุณาตรวจสอบอีเมลอีกครั้ง');
  out = out.replace(/From\s*([\d,]+)\s*reviews on Google\s*↗︎/g, 'จาก $1 รีวิวบน Google ↗︎');
  out = out.replace(/Review on\s+([^\s·]+)/g, 'รีวิวบน $1');
  out = out.replace(/(\d+)\s*days?\s*ago/g, '$1 วันที่แล้ว');
  out = out.replace(/(\d+)\s*weeks?\s*ago/g, '$1 สัปดาห์ที่แล้ว');
  out = out.replace(/(\d+)\s*months?\s*ago/g, '$1 เดือนที่แล้ว');
  out = out.replace(/(\d+)\s*years?\s*ago/g, '$1 ปีที่แล้ว');
  out = out.replace(/Save\s*(\d+)%/g, 'ลด $1%');
  out = out.replace(/THB\s*([\d,]+(?:\.\d+)?)/g, '$1 บาท');
  out = out.replace(/(\d+)\s*questions?/g, '$1 ข้อ');
  out = out.replace(/(\d+)\s*min\b/g, '$1 นาที');
  return out;
}

function translateAttrDynamicThToEn(text: string): string {
  let out = text;
  out = out.replace(/^ดูรายละเอียดประกาศ\s+(.+)$/, (_, t: string) => `View announcement details: ${thToEn[t.trim()] ?? t}`);
  out = out.replace(/^รายละเอียดประกาศ\s+(.+)$/, (_, t: string) => `Announcement details: ${thToEn[t.trim()] ?? t}`);
  out = out.replace(/^ขยายรูป\s+(.+)$/, (_, t: string) => `Enlarge image: ${thToEn[t.trim()] ?? t}`);
  out = out.replace(/^รูปประกาศขนาดใหญ่\s+(.+)$/, (_, t: string) => `Enlarged image: ${thToEn[t.trim()] ?? t}`);
  out = out.replace(/^เปิดดูภาพ:\s*(.+)$/, (_, t: string) => `View photo: ${thToEn[t.trim()] ?? t}`);
  out = out.replace(/^ประกาศที่\s*(\d+)$/, 'Announcement $1');
  out = out.replace(/^(\d+(?:\.\d+)?)\s*ดาว$/, '$1 stars');
  out = out.replace(/\s*—\s*แผนการเดินทาง$/, ' — Itinerary');
  return out;
}

const nodeMemory = new WeakMap<Node, { th: string; en: string }>();
const attrMemory = new WeakMap<Element, Map<string, { th: string; en: string }>>();
const TRANSLATED_ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;

export default function LanguageSwitcher() {
  const pathname = usePathname();
  const [language, setLanguage] = useState<'th' | 'en'>('th');

  // Restore saved language preference after hydration so SSR and initial client render always match.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(LANG_STORAGE_KEY) === 'en') setLanguage('en');
    } catch { /* Ignore storage restrictions */ }
  }, []);

  const selectLanguage = (next: 'th' | 'en') => {
    setLanguage(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent('ip-lang-change', { detail: next }));
    } catch { /* Ignore storage restrictions */ }
  };

  useEffect(() => {
    document.documentElement.lang = language;

    const translateNode = (node: Node) => {
      const parent = node.parentElement;
      if (parent && SKIP_TAGS.has(parent.tagName)) return;
      const current = node.nodeValue ?? '';
      const clean = current.trim();
      if (!clean) return;

      const saved = nodeMemory.get(node);
      if (language === 'en') {
        if (saved && current === saved.en) return;
        const source = saved && current === saved.th ? saved.th : current;
        const sourceClean = source.trim();
        const mapped = thToEn[sourceClean] ?? (THAI_RE.test(sourceClean) ? translateDynamicThToEn(sourceClean) : sourceClean);
        if (mapped !== sourceClean) {
          const nextValue = source.replace(sourceClean, mapped);
          nodeMemory.set(node, { th: source, en: nextValue });
          if (node.nodeValue !== nextValue) node.nodeValue = nextValue;
        }
      } else {
        if (saved && current === saved.en) {
          if (node.nodeValue !== saved.th) node.nodeValue = saved.th;
          return;
        }
        const mapped = enToTh[clean] ?? translateDynamicEnToTh(clean);
        if (mapped !== clean) {
          const nextValue = current.replace(clean, mapped);
          if (node.nodeValue !== nextValue) node.nodeValue = nextValue;
        }
      }
    };

    const translateElementAttrs = (el: Element) => {
      let map = attrMemory.get(el);
      for (const attr of TRANSLATED_ATTRS) {
        const current = el.getAttribute(attr);
        if (!current) continue;
        const clean = current.trim();
        if (!clean) continue;
        const saved = map?.get(attr);
        if (language === 'en') {
          if (saved && current === saved.en) continue;
          const source = saved && current === saved.th ? saved.th : current;
          const sourceClean = source.trim();
          const mapped = attrThToEn[sourceClean] ?? thToEn[sourceClean] ?? (THAI_RE.test(sourceClean) ? translateAttrDynamicThToEn(sourceClean) : sourceClean);
          if (mapped !== sourceClean) {
            const nextValue = source.replace(sourceClean, mapped);
            if (!map) { map = new Map(); attrMemory.set(el, map); }
            map.set(attr, { th: source, en: nextValue });
            if (current !== nextValue) el.setAttribute(attr, nextValue);
          }
        } else {
          if (saved && current === saved.en) {
            if (current !== saved.th) el.setAttribute(attr, saved.th);
            continue;
          }
          const mapped = attrEnToTh[clean] ?? enToTh[clean];
          if (mapped && mapped !== clean) el.setAttribute(attr, current.replace(clean, mapped));
        }
      }
    };

    const translateTree = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        translateNode(root);
        return;
      }
      if (root.nodeType === Node.ELEMENT_NODE) {
        const el = root as Element;
        if (SKIP_TAGS.has(el.tagName)) return;
        translateElementAttrs(el);
        el.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(translateElementAttrs);
      }
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        translateNode(node);
        node = walker.nextNode();
      }
    };

    const syncDocumentTitle = () => {
      const currentTitle = document.title.trim();
      if (language === 'en') {
        if (titleThToEn[currentTitle]) document.title = titleThToEn[currentTitle];
        else if (THAI_RE.test(currentTitle) && currentTitle.endsWith('| Inter Plus Consulting')) {
          const prefix = currentTitle.replace(/\s*\|\s*Inter Plus Consulting$/, '').trim();
          if (thToEn[prefix]) document.title = `${thToEn[prefix]} | Inter Plus Consulting`;
        }
      } else if (titleEnToTh[currentTitle]) {
        document.title = titleEnToTh[currentTitle];
      }
    };

    translateTree(document.body);
    syncDocumentTitle();
    const timer = window.setTimeout(() => {
      translateTree(document.body);
      syncDocumentTitle();
    }, 80);

    let observer: MutationObserver | undefined;
    if (language === 'en') {
      observer = new MutationObserver(mutations => {
        for (const mutation of mutations) {
          if (mutation.type === 'characterData') translateNode(mutation.target);
          else if (mutation.type === 'attributes' && mutation.target.nodeType === Node.ELEMENT_NODE) translateElementAttrs(mutation.target as Element);
          else mutation.addedNodes.forEach(translateTree);
        }
        syncDocumentTitle();
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['placeholder', 'aria-label', 'title', 'alt'],
      });
    }

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [language, pathname]);

  return <div className="language-switcher" aria-label="เลือกภาษา">
    <button className={language === 'th' ? 'active' : ''} onClick={() => selectLanguage('th')} type="button">TH</button>
    <span>/</span>
    <button className={language === 'en' ? 'active' : ''} onClick={() => selectLanguage('en')} type="button">EN</button>
  </div>;
}
