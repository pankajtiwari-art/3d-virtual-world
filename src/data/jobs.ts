import { JobCategory, JobDefinition, HatStyle, PropStyle } from '../game/types';

type JobSeed = [string, string, JobCategory, string, string, HatStyle, PropStyle];

const JOB_SEEDS: JobSeed[] = [
  // 1. Small Business & Street Vendors (24)
  ['chaiwala', 'Tea Stall Owner (Chaiwala)', 'Small Business & Street Vendors', '#c2410c', '#fbbf24', 'cap', 'tea-stall'],
  ['dhobi', 'Iron / Press Wala (Dhobi)', 'Small Business & Street Vendors', '#0369a1', '#e0f2fe', 'none', 'iron-cart'],
  ['kirana', 'Kirana Store Owner', 'Small Business & Street Vendors', '#15803d', '#fde047', 'none', 'kirana-stall'],
  ['veg_vendor', 'Vegetable Vendor (Sabziwala)', 'Small Business & Street Vendors', '#16a34a', '#f97316', 'turban', 'veg-cart'],
  ['fruit_vendor', 'Fruit Cart Seller', 'Small Business & Street Vendors', '#ea580c', '#84cc16', 'cap', 'veg-cart'],
  ['barber', 'Neighborhood Barber (Nai)', 'Small Business & Street Vendors', '#f8fafc', '#ef4444', 'none', 'barber-stand'],
  ['tailor', 'Master Tailor (Darzi)', 'Small Business & Street Vendors', '#7c3aed', '#f472b6', 'none', 'kiosk-desk'],
  ['street_food', 'Chaat & Pani Puri Cart', 'Small Business & Street Vendors', '#dc2626', '#facc15', 'cap', 'food-cart'],
  ['bakery_owner', 'Local Bakery Owner', 'Small Business & Street Vendors', '#fffbeb', '#d97706', 'chef', 'bakery-stand'],
  ['mechanic', 'Auto & Bike Mechanic', 'Small Business & Street Vendors', '#1e3a8a', '#f59e0b', 'cap', 'workshop-bench'],
  ['mobile_repair', 'Mobile Repair Technician', 'Small Business & Street Vendors', '#0284c7', '#38bdf8', 'none', 'kiosk-desk'],
  ['flower_seller', 'Flower & Garland Seller (Phoolwala)', 'Small Business & Street Vendors', '#db2777', '#fbbf24', 'none', 'flower-stall'],
  ['halwai', 'Sweet Shop Maker (Halwai)', 'Small Business & Street Vendors', '#d97706', '#fef08a', 'chef', 'bakery-stand'],
  ['paan_shop', 'Paan & Mouth Freshener Shop', 'Small Business & Street Vendors', '#15803d', '#ef4444', 'none', 'kirana-stall'],
  ['cobbler', 'Shoe Maker & Cobbler (Mochi)', 'Small Business & Street Vendors', '#78350f', '#fbbf24', 'cap', 'workshop-bench'],
  ['newspaper_vendor', 'Newspaper & Magazine Stand', 'Small Business & Street Vendors', '#334155', '#e2e8f0', 'cap', 'kiosk-desk'],
  ['bookshop', 'Stationery & Bookshop Owner', 'Small Business & Street Vendors', '#4338ca', '#fbbf24', 'none', 'kiosk-desk'],
  ['jeweler', 'Goldsmith & Jeweler (Sunar)', 'Small Business & Street Vendors', '#b45309', '#fde047', 'none', 'kirana-stall'],
  ['potter', 'Clay Potter (Kumhar)', 'Small Business & Street Vendors', '#9a3412', '#fed7aa', 'turban', 'workshop-bench'],
  ['bangle_seller', 'Bangle & Craft Seller', 'Small Business & Street Vendors', '#be185d', '#f472b6', 'none', 'flower-stall'],
  ['key_maker', 'Locksmith & Key Maker', 'Small Business & Street Vendors', '#475569', '#f59e0b', 'cap', 'workshop-bench'],
  ['cycle_repair', 'Bicycle Repair Shop', 'Small Business & Street Vendors', '#0f766e', '#2dd4bf', 'cap', 'workshop-bench'],
  ['icecream_cart', 'Kulfi & Ice Cream Cart', 'Small Business & Street Vendors', '#ec4899', '#fef08a', 'cap', 'food-cart'],
  ['balloon_seller', 'Balloon & Toy Vendor', 'Small Business & Street Vendors', '#7c3aed', '#38bdf8', 'cap', 'flower-stall'],

  // 2. Emergency & Civic (16)
  ['police', 'Police Officer', 'Emergency & Civic', '#b45309', '#78350f', 'police', 'police-booth'],
  ['traffic_cop', 'Traffic Police Officer', 'Emergency & Civic', '#f8fafc', '#1e293b', 'police', 'police-booth'],
  ['firefighter', 'Firefighter', 'Emergency & Civic', '#dc2626', '#facc15', 'hardhat', 'police-booth'],
  ['doctor', 'City Doctor', 'Emergency & Civic', '#f8fafc', '#0ea5e9', 'doctor', 'clinic-tent'],
  ['nurse', 'Hospital Nurse', 'Emergency & Civic', '#0284c7', '#f8fafc', 'doctor', 'clinic-tent'],
  ['ambulance_driver', 'Ambulance Paramedic Driver', 'Emergency & Civic', '#ef4444', '#f8fafc', 'cap', 'clinic-tent'],
  ['postman', 'Postman (Dakwala)', 'Emergency & Civic', '#92400e', '#dc2626', 'cap', 'kiosk-desk'],
  ['sanitation', 'City Sanitation Worker', 'Emergency & Civic', '#f97316', '#facc15', 'cap', 'workshop-bench'],
  ['pharmacist', 'Medical Store Pharmacist', 'Emergency & Civic', '#10b981', '#f8fafc', 'doctor', 'clinic-tent'],
  ['dentist', 'Dental Surgeon', 'Emergency & Civic', '#06b6d4', '#f8fafc', 'doctor', 'clinic-tent'],
  ['veterinarian', 'Animal Vet Doctor', 'Emergency & Civic', '#059669', '#a7f3d0', 'doctor', 'clinic-tent'],
  ['municipality_inspector', 'Civic Municipality Inspector', 'Emergency & Civic', '#334155', '#38bdf8', 'cap', 'police-booth'],
  ['librarian', 'Public Librarian', 'Emergency & Civic', '#6d28d9', '#ddd6fe', 'none', 'kiosk-desk'],
  ['judge', 'City Magistrate & Judge', 'Emergency & Civic', '#0f172a', '#f8fafc', 'none', 'kiosk-desk'],
  ['lawyer', 'Advocate & Lawyer', 'Emergency & Civic', '#1e293b', '#e2e8f0', 'none', 'kiosk-desk'],
  ['disaster_rescuer', 'NDRF Rescue Responder', 'Emergency & Civic', '#ea580c', '#1e293b', 'hardhat', 'police-booth'],

  // 3. Agriculture & Labor (16)
  ['farmer', 'Farmer (Kisan)', 'Agriculture & Labor', '#65a30d', '#facc15', 'farmer', 'farm-patch'],
  ['gardener', 'Park Gardener (Mali)', 'Agriculture & Labor', '#15803d', '#86efac', 'farmer', 'farm-patch'],
  ['dairy_farmer', 'Dairy Farmer (Dudhwala)', 'Agriculture & Labor', '#f1f5f9', '#0284c7', 'turban', 'farm-patch'],
  ['builder', 'Construction Builder', 'Agriculture & Labor', '#ea580c', '#facc15', 'hardhat', 'workshop-bench'],
  ['carpenter', 'Master Carpenter (Badhai)', 'Agriculture & Labor', '#92400e', '#fde68a', 'cap', 'workshop-bench'],
  ['electrician', 'Certified Electrician', 'Agriculture & Labor', '#eab308', '#1e293b', 'hardhat', 'workshop-bench'],
  ['plumber', 'Pipe & Water Plumber', 'Agriculture & Labor', '#2563eb', '#93c5fd', 'cap', 'workshop-bench'],
  ['painter', 'House Painter', 'Agriculture & Labor', '#f8fafc', '#ec4899', 'cap', 'workshop-bench'],
  ['welder', 'Metal Fabricator & Welder', 'Agriculture & Labor', '#475569', '#f97316', 'hardhat', 'workshop-bench'],
  ['mason', 'Brick Mason (Rajmistri)', 'Agriculture & Labor', '#b91c1c', '#d6d3d1', 'hardhat', 'workshop-bench'],
  ['fisherman', 'Riverside Fisherman', 'Agriculture & Labor', '#0369a1', '#facc15', 'farmer', 'farm-patch'],
  ['beekeeper', 'Organic Beekeeper', 'Agriculture & Labor', '#ca8a04', '#fef9c3', 'farmer', 'farm-patch'],
  ['nursery_grower', 'Plant Nursery Grower', 'Agriculture & Labor', '#16a34a', '#bbf7d0', 'farmer', 'flower-stall'],
  ['solar_tech', 'Solar Panel Technician', 'Agriculture & Labor', '#0284c7', '#fbbf24', 'hardhat', 'workshop-bench'],
  ['crane_operator', 'Tower Crane Operator', 'Agriculture & Labor', '#d97706', '#1e293b', 'hardhat', 'workshop-bench'],
  ['blacksmith', 'Iron Blacksmith (Lohar)', 'Agriculture & Labor', '#292524', '#ef4444', 'none', 'workshop-bench'],

  // 4. Transport & Commercial (20)
  ['train_driver', 'Loco Pilot (Train Driver)', 'Transport & Commercial', '#1d4ed8', '#facc15', 'police', 'kiosk-desk'],
  ['bus_driver', 'City Bus Driver', 'Transport & Commercial', '#b45309', '#fde68a', 'cap', 'kiosk-desk'],
  ['taxi_driver', 'City Taxi Driver', 'Transport & Commercial', '#0f172a', '#facc15', 'cap', 'kiosk-desk'],
  ['auto_driver', 'Auto-Rickshaw Driver', 'Transport & Commercial', '#64748b', '#16a34a', 'cap', 'kiosk-desk'],
  ['delivery_rider', 'Express Delivery Rider', 'Transport & Commercial', '#dc2626', '#f8fafc', 'hardhat', 'food-cart'],
  ['mall_manager', 'Shopping Mall Manager', 'Transport & Commercial', '#312e81', '#e0e7ff', 'none', 'kiosk-desk'],
  ['cashier', 'Supermarket Cashier', 'Transport & Commercial', '#0d9488', '#f8fafc', 'cap', 'kirana-stall'],
  ['security_guard', 'Building Security Guard', 'Transport & Commercial', '#1e3a8a', '#93c5fd', 'police', 'police-booth'],
  ['bank_clerk', 'Bank Officer & Clerk', 'Transport & Commercial', '#1e40af', '#f8fafc', 'none', 'kiosk-desk'],
  ['teacher', 'School Teacher', 'Transport & Commercial', '#7c2d12', '#fef3c7', 'none', 'kiosk-desk'],
  ['professor', 'University Professor', 'Transport & Commercial', '#4c1d95', '#e9d5ff', 'none', 'kiosk-desk'],
  ['real_estate', 'Property & Estate Agent', 'Transport & Commercial', '#0f766e', '#fbbf24', 'none', 'kiosk-desk'],
  ['accountant', 'Chartered Accountant (CA)', 'Transport & Commercial', '#1e293b', '#38bdf8', 'none', 'kiosk-desk'],
  ['station_master', 'Railway Station Master', 'Transport & Commercial', '#f8fafc', '#dc2626', 'police', 'police-booth'],
  ['ticket_collector', 'Train Ticket Collector (TTE)', 'Transport & Commercial', '#0f172a', '#facc15', 'police', 'kiosk-desk'],
  ['truck_driver', 'Highway Freight Driver', 'Transport & Commercial', '#b45309', '#f97316', 'turban', 'workshop-bench'],
  ['pilot', 'Commercial Airline Pilot', 'Transport & Commercial', '#0f172a', '#fbbf24', 'police', 'kiosk-desk'],
  ['travel_agent', 'Tour & Travel Planner', 'Transport & Commercial', '#0284c7', '#fbbf24', 'cap', 'kiosk-desk'],
  ['warehouse_mgr', 'Logistics Warehouse Lead', 'Transport & Commercial', '#ca8a04', '#1e293b', 'hardhat', 'workshop-bench'],
  ['mayor', 'City Mayor & Civic Leader', 'Transport & Commercial', '#1e1b4b', '#fbbf24', 'crown', 'kiosk-desk'],

  // 5. Food & Hospitality (14)
  ['chef', 'Executive Chef', 'Food & Hospitality', '#f8fafc', '#dc2626', 'chef', 'food-cart'],
  ['barista', 'Specialty Coffee Barista', 'Food & Hospitality', '#451a03', '#f59e0b', 'cap', 'tea-stall'],
  ['dhaba_owner', 'Highway Dhaba Owner', 'Food & Hospitality', '#b91c1c', '#facc15', 'turban', 'food-cart'],
  ['dosa_maker', 'South Indian Dosa Chef', 'Food & Hospitality', '#f8fafc', '#16a34a', 'chef', 'food-cart'],
  ['biryani_chef', 'Royal Biryani Master', 'Food & Hospitality', '#991b1b', '#fbbf24', 'chef', 'food-cart'],
  ['samosa_vendor', 'Samosa & Kachori Stall', 'Food & Hospitality', '#d97706', '#fef08a', 'cap', 'food-cart'],
  ['juice_bar', 'Fresh Sugarcane & Juice Bar', 'Food & Hospitality', '#65a30d', '#facc15', 'cap', 'tea-stall'],
  ['hotel_mgr', 'Boutique Hotel Manager', 'Food & Hospitality', '#312e81', '#fbbf24', 'none', 'kiosk-desk'],
  ['waiter', 'Restaurant Server', 'Food & Hospitality', '#1e293b', '#f8fafc', 'none', 'bakery-stand'],
  ['pastry_chef', 'Cake & Pastry Artist', 'Food & Hospitality', '#f472b6', '#fffbeb', 'chef', 'bakery-stand'],
  ['tiffin_service', 'Home Tiffin Service Owner', 'Food & Hospitality', '#ea580c', '#fed7aa', 'none', 'food-cart'],
  ['pizza_maker', 'Artisan Pizza Baker', 'Food & Hospitality', '#dc2626', '#16a34a', 'chef', 'bakery-stand'],
  ['tea_taster', 'Assam Tea Sommelier', 'Food & Hospitality', '#065f46', '#fde047', 'none', 'tea-stall'],
  ['caterer', 'Wedding Event Caterer', 'Food & Hospitality', '#7e22ce', '#fbbf24', 'chef', 'bakery-stand'],

  // 6. Tech, Media & Arts (18)
  ['software_dev', 'Software Developer', 'Tech, Media & Arts', '#2563eb', '#38bdf8', 'beanie', 'kiosk-desk'],
  ['game_dev', '3D Game Developer', 'Tech, Media & Arts', '#7c3aed', '#22d3ee', 'beanie', 'kiosk-desk'],
  ['journalist', 'News Journalist & Reporter', 'Tech, Media & Arts', '#dc2626', '#f8fafc', 'none', 'kiosk-desk'],
  ['athlete', 'Pro Cricket Athlete', 'Tech, Media & Arts', '#1d4ed8', '#f97316', 'cap', 'music-busker'],
  ['musician', 'Street & Stage Musician', 'Tech, Media & Arts', '#9333ea', '#f472b6', 'beanie', 'music-busker'],
  ['vlogger', 'Reels & Content Creator', 'Tech, Media & Arts', '#e11d48', '#fbbf24', 'cap', 'music-busker'],
  ['photographer', 'Wedding & Street Photographer', 'Tech, Media & Arts', '#334155', '#f59e0b', 'beanie', 'kiosk-desk'],
  ['architect', 'Urban City Architect', 'Tech, Media & Arts', '#0f172a', '#38bdf8', 'hardhat', 'kiosk-desk'],
  ['fashion_designer', 'Fashion & Textile Designer', 'Tech, Media & Arts', '#be185d', '#fde047', 'none', 'flower-stall'],
  ['dj', 'Live Event DJ', 'Tech, Media & Arts', '#4f46e5', '#22d3ee', 'beanie', 'music-busker'],
  ['dancer', 'Classical & Bollywood Dancer', 'Tech, Media & Arts', '#db2777', '#fbbf24', 'crown', 'music-busker'],
  ['actor', 'Theatre & Film Actor', 'Tech, Media & Arts', '#991b1b', '#fbbf24', 'none', 'music-busker'],
  ['scientist', 'Research Scientist', 'Tech, Media & Arts', '#f8fafc', '#10b981', 'doctor', 'clinic-tent'],
  ['yoga_instructor', 'Yoga & Wellness Coach', 'Tech, Media & Arts', '#f97316', '#fef3c7', 'none', 'farm-patch'],
  ['fitness_trainer', 'Gym Fitness Trainer', 'Tech, Media & Arts', '#0f172a', '#22c55e', 'cap', 'music-busker'],
  ['graphic_designer', 'Brand & UI Designer', 'Tech, Media & Arts', '#6366f1', '#f472b6', 'beanie', 'kiosk-desk'],
  ['astrologer', 'Vedic Astrologer & Palm Reader', 'Tech, Media & Arts', '#ea580c', '#fde047', 'turban', 'kiosk-desk'],
  ['chess_master', 'Grandmaster Chess Coach', 'Tech, Media & Arts', '#1e293b', '#f8fafc', 'none', 'kiosk-desk'],
];

export const JOBS: JobDefinition[] = JOB_SEEDS.map(
  ([id, title, category, outfitColor, accentColor, hat, prop]) => ({
    id,
    title,
    category,
    outfitColor,
    accentColor,
    hat,
    prop,
  })
);

export const JOB_MAP: Record<string, JobDefinition> = Object.fromEntries(
  JOBS.map((j) => [j.id, j])
);

export const JOB_CATEGORIES: JobCategory[] = [
  'Small Business & Street Vendors',
  'Emergency & Civic',
  'Agriculture & Labor',
  'Transport & Commercial',
  'Food & Hospitality',
  'Tech, Media & Arts',
];

export function getJobById(jobId: string): JobDefinition {
  return JOB_MAP[jobId] ?? JOBS[0];
}
