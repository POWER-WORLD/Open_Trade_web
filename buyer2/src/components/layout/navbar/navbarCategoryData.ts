export type NavbarCategory = {
  name: string;
  icon: string;
  count?: string | null;
  bgFrom?: string;
  bgTo?: string;
  iconBg?: string;
};

export const seller_space_categories: NavbarCategory[] = [
  { name: "All", icon: "fa-list" },
  { name: "Clothing Stores", count: "1,234", icon: "fa-shirt", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-600" },
  { name: "Electronic Shops", count: "892", icon: "fa-laptop", bgFrom: "from-indigo-50", bgTo: "to-indigo-100", iconBg: "bg-indigo-600" },
  { name: "Grocery Stores", count: "2,456", icon: "fa-basket-shopping", bgFrom: "from-green-50", bgTo: "to-green-100", iconBg: "bg-green-600" },
  { name: "Supermarkets", count: "456", icon: "fa-cart-shopping", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Bakeries", count: "856", icon: "fa-bread-slice", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Pharmacies", count: "567", icon: "fa-prescription-bottle-medical", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Hardware Stores", count: "312", icon: "fa-hammer", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Bookshops", count: "612", icon: "fa-book", bgFrom: "from-purple-50", bgTo: "to-purple-100", iconBg: "bg-purple-600" },
  { name: "Furniture Stores", count: "423", icon: "fa-couch", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Jewellery Shops", count: "189", icon: "fa-gem", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Pet Shops", count: "276", icon: "fa-paw", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-600" },
  { name: "Florists", count: "345", icon: "fa-seedling", bgFrom: "from-emerald-50", bgTo: "to-emerald-100", iconBg: "bg-emerald-600" },
  { name: "Stationery Shops", count: "512", icon: "fa-paperclip", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-600" },
  { name: "Sports Shops", count: "289", icon: "fa-dumbbell", bgFrom: "from-lime-50", bgTo: "to-lime-100", iconBg: "bg-lime-600" },
  { name: "Convenience Stores", count: "1,123", icon: "fa-store", bgFrom: "from-rose-50", bgTo: "to-rose-100", iconBg: "bg-rose-600" },
];

export const productCategories: NavbarCategory[] = [
  { name: "All", icon: "fa-list" },
  { name: "Mobiles", count: "5,234", icon: "fa-mobile", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-600" },
  { name: "Laptops", count: "2,921", icon: "fa-laptop", bgFrom: "from-indigo-50", bgTo: "to-indigo-100", iconBg: "bg-indigo-600" },
  { name: "T-shirts", count: "13,456", icon: "fa-shirt", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Jeans", count: "8,234", icon: "fa-person", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-600" },
  { name: "Refrigerators", count: "1,567", icon: "fa-snowflake", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Microwave Ovens", count: "890", icon: "fa-fire-burner", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Sofas", count: "1,234", icon: "fa-couch", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Dining Tables", count: "856", icon: "fa-utensils", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Milk", count: "12,456", icon: "fa-bottle-droplet", bgFrom: "from-blue-100", bgTo: "to-blue-200", iconBg: "bg-blue-500" },
  { name: "Bread", count: "15,234", icon: "fa-bread-slice", bgFrom: "from-yellow-100", bgTo: "to-yellow-200", iconBg: "bg-yellow-600" },
  { name: "Shampoo", count: "8,921", icon: "fa-pump-soap", bgFrom: "from-purple-50", bgTo: "to-purple-100", iconBg: "bg-purple-600" },
  { name: "Toothpaste", count: "6,456", icon: "fa-tooth", bgFrom: "from-teal-100", bgTo: "to-teal-200", iconBg: "bg-teal-500" },
  { name: "Luxury Watches", count: "2,890", icon: "fa-clock", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Designer Bags", count: "4,123", icon: "fa-bag-shopping", bgFrom: "from-pink-100", bgTo: "to-pink-200", iconBg: "bg-pink-500" },
  { name: "Life Insurance", count: "567", icon: "fa-shield-heart", bgFrom: "from-red-100", bgTo: "to-red-200", iconBg: "bg-red-500" },
  { name: "Fire Extinguishers", count: "234", icon: "fa-fire-extinguisher", bgFrom: "from-rose-100", bgTo: "to-rose-200", iconBg: "bg-rose-600" },
];

export const serviceCategories: NavbarCategory[] = [
  { name: "All", icon: "fa-list", count: null },
  { name: "Home Services", icon: "fa-house-chimney-crack", count: "4,512", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Personal Care", icon: "fa-spa", count: "3,890", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-500" },
  { name: "Salon & Spa", icon: "fa-scissors", count: "2,340", bgFrom: "from-rose-50", bgTo: "to-rose-100", iconBg: "bg-rose-500" },
  { name: "Automotive", icon: "fa-car-wrench", count: "1,678", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-700" },
  { name: "Repair & Fixing", icon: "fa-screwdriver-wrench", count: "2,901", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Web Development", icon: "fa-code", count: "6,120", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-600" },
  { name: "App Development", icon: "fa-mobile-screen", count: "3,456", bgFrom: "from-indigo-50", bgTo: "to-indigo-100", iconBg: "bg-indigo-600" },
  { name: "Graphic Design", icon: "fa-pen-nib", count: "5,234", bgFrom: "from-violet-50", bgTo: "to-violet-100", iconBg: "bg-violet-600" },
  { name: "Video Editing", icon: "fa-film", count: "2,780", bgFrom: "from-fuchsia-50", bgTo: "to-fuchsia-100", iconBg: "bg-fuchsia-600" },
  { name: "Content Writing", icon: "fa-file-pen", count: "4,109", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "SEO & Marketing", icon: "fa-chart-line", count: "3,670", bgFrom: "from-lime-50", bgTo: "to-lime-100", iconBg: "bg-lime-600" },
  { name: "IT Support", icon: "fa-server", count: "1,890", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-700" },
  { name: "Virtual Assistant", icon: "fa-headset", count: "2,456", bgFrom: "from-sky-50", bgTo: "to-sky-100", iconBg: "bg-sky-600" },
  { name: "Legal", icon: "fa-scale-balanced", count: "890", bgFrom: "from-slate-50", bgTo: "to-slate-100", iconBg: "bg-slate-700" },
  { name: "Accounting", icon: "fa-calculator", count: "1,230", bgFrom: "from-emerald-50", bgTo: "to-emerald-100", iconBg: "bg-emerald-700" },
  { name: "Healthcare", icon: "fa-stethoscope", count: "2,100", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Coaching", icon: "fa-graduation-cap", count: "1,567", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Architecture", icon: "fa-drafting-compass", count: "456", bgFrom: "from-stone-50", bgTo: "to-stone-100", iconBg: "bg-stone-600" },
  { name: "Consulting", icon: "fa-briefcase", count: "1,123", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-700" },
  { name: "Event Management", icon: "fa-calendar-star", count: "789", bgFrom: "from-purple-50", bgTo: "to-purple-100", iconBg: "bg-purple-600" },
  { name: "Logistics", icon: "fa-truck-fast", count: "678", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-600" },
  { name: "Cloud & DevOps", icon: "fa-cloud", count: "934", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-800" },
  { name: "Recruitment", icon: "fa-users", count: "567", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-600" },
  { name: "Print Shop", icon: "fa-print", count: "345", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-700" },
  { name: "Restaurant", icon: "fa-utensils", count: "2,908", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-500" },
];

export const serviceProviderCategories: NavbarCategory[] = [
  { name: "All", icon: "fa-list", count: null },
  { name: "Local Services", icon: "fa-location-dot", count: "3,210", bgFrom: "from-green-50", bgTo: "to-green-100", iconBg: "bg-green-600" },
  { name: "In-Shop Services", icon: "fa-shop", count: "1,845", bgFrom: "from-amber-50", bgTo: "to-amber-100", iconBg: "bg-amber-600" },
  { name: "Online Services", icon: "fa-globe", count: "5,102", bgFrom: "from-sky-50", bgTo: "to-sky-100", iconBg: "bg-sky-600" },
  { name: "Professionals", icon: "fa-user-tie", count: "2,376", bgFrom: "from-blue-50", bgTo: "to-blue-100", iconBg: "bg-blue-700" },
  { name: "Freelancers", icon: "fa-laptop", count: "8,940", bgFrom: "from-violet-50", bgTo: "to-violet-100", iconBg: "bg-violet-600" },
  { name: "Agencies", icon: "fa-building", count: "1,267", bgFrom: "from-rose-50", bgTo: "to-rose-100", iconBg: "bg-rose-600" },
  { name: "Consulting Firms", icon: "fa-briefcase", count: "934", bgFrom: "from-orange-50", bgTo: "to-orange-100", iconBg: "bg-orange-600" },
  { name: "Enterprise", icon: "fa-city", count: "412", bgFrom: "from-indigo-50", bgTo: "to-indigo-100", iconBg: "bg-indigo-700" },
  { name: "Home Services", icon: "fa-house-chimney-crack", count: "2,100", bgFrom: "from-teal-50", bgTo: "to-teal-100", iconBg: "bg-teal-600" },
  { name: "Healthcare", icon: "fa-stethoscope", count: "789", bgFrom: "from-red-50", bgTo: "to-red-100", iconBg: "bg-red-600" },
  { name: "Legal & Finance", icon: "fa-scale-balanced", count: "567", bgFrom: "from-slate-50", bgTo: "to-slate-100", iconBg: "bg-slate-700" },
  { name: "IT & Tech", icon: "fa-code", count: "4,321", bgFrom: "from-cyan-50", bgTo: "to-cyan-100", iconBg: "bg-cyan-700" },
  { name: "Design & Creative", icon: "fa-palette", count: "3,670", bgFrom: "from-pink-50", bgTo: "to-pink-100", iconBg: "bg-pink-600" },
  { name: "Marketing & SEO", icon: "fa-chart-line", count: "2,890", bgFrom: "from-lime-50", bgTo: "to-lime-100", iconBg: "bg-lime-600" },
  { name: "Events", icon: "fa-calendar-star", count: "678", bgFrom: "from-purple-50", bgTo: "to-purple-100", iconBg: "bg-purple-600" },
  { name: "Education & Coaching", icon: "fa-graduation-cap", count: "1,234", bgFrom: "from-yellow-50", bgTo: "to-yellow-100", iconBg: "bg-yellow-600" },
  { name: "Logistics & BPO", icon: "fa-truck-fast", count: "445", bgFrom: "from-gray-100", bgTo: "to-gray-200", iconBg: "bg-gray-600" },
];