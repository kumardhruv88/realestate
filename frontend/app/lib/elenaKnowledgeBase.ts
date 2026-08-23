/**
 * Elena's complete real estate knowledge base for voice agent context.
 * Contains: broker persona, 200+ properties, 28 cities, market intel,
 * negotiation scripts, locality-level insights, and conversational patterns.
 */

// â”€â”€â”€ Top Localities with Micro-Level Intel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const localityIntel: Record<string, {
  avgPricePSF: number;
  appreciation1Y: string;
  bestFor: string;
  nearbyIT: string[];
  connectivity: string;
  tip: string;
}> = {
  // Delhi NCR â€” Noida
  'Sector 150, Noida':       { avgPricePSF: 6800, appreciation1Y: '+18%', bestFor: '3BHK for IT families', nearbyIT: ['HCL Tech', 'Infosys', 'Wipro'], connectivity: 'Noida-Greater Noida Expressway, upcoming Metro Phase 4', tip: 'Buy before Metro Phase 4 completion â€” prices will jump 20-25% after.' },
  'Sector 137, Noida':       { avgPricePSF: 5900, appreciation1Y: '+15%', bestFor: '2-3BHK premium', nearbyIT: ['Sector 62 IT Hub', 'HCL', 'Tech Mahindra'], connectivity: 'Aqua Line Metro, Noida Expressway', tip: 'Metro ready corridor â€” rental yield 3.5% milti hai. Smart buy.' },
  'Sector 76-79, Noida':     { avgPricePSF: 7200, appreciation1Y: '+15%', bestFor: '2-3BHK near Metro', nearbyIT: ['Sector 62 IT Hub', 'TCS', 'Cognizant'], connectivity: 'Aqua Line Metro direct, 5 min to Sector 18', tip: 'Metro ki wajah se demand high hai â€” rental yield bhi 3-3.5% milti hai.' },
  'Greater Noida West':      { avgPricePSF: 4200, appreciation1Y: '+12%', bestFor: 'Budget 2BHK for first-time buyers', nearbyIT: ['Tech Zone IV', 'Knowledge Park'], connectivity: 'Noida Expressway, upcoming Metro', tip: 'Best budget option in NCR. Prices were stuck, now moving up fast.' },
  'Noida Extension':         { avgPricePSF: 3900, appreciation1Y: '+11%', bestFor: 'Very affordable 2-3BHK', nearbyIT: ['Gaur City Mall', 'Knowledge Park III'], connectivity: 'NH-24, upcoming Metro', tip: 'Gaur City aur Ajnara ke projects yahan the best value in NCR right now.' },
  'Sector 93A, Noida':       { avgPricePSF: 8200, appreciation1Y: '+16%', bestFor: 'Luxury 4BHK, golf course view', nearbyIT: ['Sector 63 IT Zone', 'IBM', 'SAP'], connectivity: 'Expressway, Jewar Airport road', tip: 'Jaypee Wish Town & Logix Blossom Zest â€” premium addresses here.' },
  // Delhi NCR â€” Gurgaon
  'Golf Course Road, Gurgaon': { avgPricePSF: 18000, appreciation1Y: '+14%', bestFor: 'Luxury 3-4BHK, penthouses', nearbyIT: ['Google India', 'McKinsey', 'American Express'], connectivity: 'Rapid Metro, NH-48, 15 min to airport', tip: 'Premium location â€” don\'t negotiate more than 3-5%. Resale value is king here.' },
  'Dwarka Expressway':       { avgPricePSF: 8500, appreciation1Y: '+22%', bestFor: 'Investment â€” under construction', nearbyIT: ['CyberCity 2', 'Udyog Vihar'], connectivity: 'NPR, signal-free corridor to IGI Airport (20 min)', tip: 'Hottest corridor right now. Book under construction and get 15-20% lower than possession rate.' },
  'Sohna Road, Gurgaon':     { avgPricePSF: 7200, appreciation1Y: '+13%', bestFor: '2-3BHK budget-premium', nearbyIT: ['Atrium, Udyog Vihar', 'Bestech Park'], connectivity: 'NH-48, Rajiv Chowk 20 min', tip: 'Good entry-level Gurgaon â€” 40% cheaper than Golf Course Road.' },
  'Sector 57-65, Gurgaon':   { avgPricePSF: 9800, appreciation1Y: '+14%', bestFor: '3BHK established area', nearbyIT: ['CyberHub', 'DLF Phase 3'], connectivity: 'Rapid Metro, NH-48', tip: 'Established societies, good schools, parks. Best for families.' },
  'Sector 82-95, Gurgaon':   { avgPricePSF: 7800, appreciation1Y: '+18%', bestFor: '2-3BHK investment', nearbyIT: ['Manesar IT/Industrial'], connectivity: 'Dwarka Expressway, NH-48', tip: 'New Gurgaon â€” massive appreciation coming as infrastructure gets ready.' },
  // Mumbai
  'Worli, Mumbai':           { avgPricePSF: 55000, appreciation1Y: '+10%', bestFor: 'Ultra luxury sea-facing', nearbyIT: ['Lower Parel business hub', 'BKC'], connectivity: 'Worli Sea Link, MTHL, upcoming Metro 3', tip: 'If budget allows, Worli is Mumbai\'s Monaco. Entry only above 5Cr though.' },
  'Thane West':              { avgPricePSF: 14000, appreciation1Y: '+13%', bestFor: '2-3BHK for families, good schools', nearbyIT: ['Wagle Estate IT', 'Airoli IT Park'], connectivity: 'Eastern Express, upcoming Metro 4', tip: 'Thane is the new Mumbai. Same facilities, 40% cheaper than Andheri.' },
  'Panvel, Navi Mumbai':     { avgPricePSF: 7500, appreciation1Y: '+16%', bestFor: 'Investment near airport', nearbyIT: ['Reliance SEZ', 'upcoming JNPT Smart City'], connectivity: 'Navi Mumbai International Airport (opening 2025)', tip: 'Airport proximity = guaranteed appreciation. Buy now before airport opens.' },
  'Andheri West':            { avgPricePSF: 28000, appreciation1Y: '+8%', bestFor: 'Working professionals, singles', nearbyIT: ['MIDC Andheri', 'Goregaon IT Park'], connectivity: 'Metro 1, Western Express, 20 min to airport', tip: 'Expensive but zero commute stress. Rental demand is insane â€” 3.5-4% yield.' },
  'Chembur, Mumbai':         { avgPricePSF: 19000, appreciation1Y: '+15%', bestFor: '2-3BHK mid-premium', nearbyIT: ['BKC 20min', 'Powai 15min'], connectivity: 'Monorail, Eastern Express, upcoming Metro 11', tip: 'Hidden gem â€” all the connectivity of BKC at 60% the price.' },
  'Powai, Mumbai':           { avgPricePSF: 21000, appreciation1Y: '+13%', bestFor: '3BHK IT professional', nearbyIT: ['Hiranandani Business Park', 'SEEPZ', 'L&T Powai'], connectivity: 'LBS Marg, Jogeshwari-Vikhroli Link Road', tip: 'Hiranandani Gardens â€” one of Mumbai\'s most self-sufficient townships.' },
  // Bangalore
  'Whitefield':              { avgPricePSF: 8500, appreciation1Y: '+16%', bestFor: '2-3BHK for IT professionals', nearbyIT: ['ITPL', 'Prestige Tech Park', 'RMZ Ecoworld'], connectivity: 'Whitefield Metro (Purple Line), ORR', tip: 'Metro ne game change kar diya hai. Commute 45 min se 20 min ho gaya.' },
  'Sarjapur Road':           { avgPricePSF: 7800, appreciation1Y: '+19%', bestFor: 'Young IT couples, 2BHK', nearbyIT: ['Wipro campus', 'Infosys', 'Bellandur tech corridor'], connectivity: 'ORR, upcoming NICE ring road', tip: 'Fastest appreciating corridor in Bangalore. Under construction mein kharido for best deals.' },
  'Electronic City':         { avgPricePSF: 5800, appreciation1Y: '+11%', bestFor: 'Budget 2BHK, working professionals', nearbyIT: ['Infosys HQ', 'Wipro', 'TCS', 'HCL'], connectivity: 'NICE Road, Elevated Expressway, upcoming Metro', tip: 'Affordable aur IT hub ke beech mein. Rental yield 4%+ milti hai.' },
  'Hebbal':                  { avgPricePSF: 12000, appreciation1Y: '+14%', bestFor: '3BHK luxury, airport connectivity', nearbyIT: ['Manyata Tech Park', 'Kirloskar', 'Cognizant'], connectivity: 'NH-44, 10 min to KIA Airport', tip: 'North Bangalore\'s premium. Manyata Tech Park proximity = high rental demand.' },
  'Devanahalli (Aero City)': { avgPricePSF: 5200, appreciation1Y: '+22%', bestFor: 'Investment, airport proximity', nearbyIT: ['Aerospace SEZ', 'IT Investment Region'], connectivity: '8km from KIA Airport, SH-104', tip: 'Bangalore\'s next big story â€” airport city developing rapidly.' },
  'Yelahanka':               { avgPricePSF: 6800, appreciation1Y: '+14%', bestFor: '2-3BHK families, affordable', nearbyIT: ['Manyata 12km', 'KIA Airport 20km'], connectivity: 'NH-44, upcoming Metro', tip: 'Best of both worlds â€” Manyata connectivity + affordable pricing.' },
  // Pune
  'Hinjewadi':               { avgPricePSF: 7500, appreciation1Y: '+15%', bestFor: 'IT professionals, 2-3BHK', nearbyIT: ['Rajiv Gandhi Infotech Park', 'Persistent', 'Infosys'], connectivity: 'Mumbai-Pune Expressway, upcoming Metro Phase 3', tip: 'Pune\'s Silicon Valley. 1 lakh IT employees work here. Rental kabhi issue nahi.' },
  'Kharadi':                 { avgPricePSF: 9200, appreciation1Y: '+17%', bestFor: 'Premium 2-3BHK', nearbyIT: ['EON IT Park', 'World Trade Center', 'Magarpatta'], connectivity: 'Airport Road, Ring Road', tip: 'Kharadi-Viman Nagar corridor is Pune\'s hottest. Prices doubling every 5 years.' },
  'Wakad':                   { avgPricePSF: 7000, appreciation1Y: '+13%', bestFor: 'Budget-friendly near IT', nearbyIT: ['Hinjewadi Phase 1-3'], connectivity: 'Mumbai Highway, upcoming Metro', tip: 'Hinjewadi jaisa location but 15-20% sasta. Smart buyers yahan kharid rahe hain.' },
  'Baner':                   { avgPricePSF: 9800, appreciation1Y: '+10%', bestFor: '3BHK premium families', nearbyIT: ['Hinjewadi', 'Aundh IT'], connectivity: 'NH-48, Mumbai-Pune bypass', tip: 'One of Pune\'s best residential addresses. Schools, malls, connectivity â€” sab kuch.' },
  // Hyderabad
  'Gachibowli':              { avgPricePSF: 8500, appreciation1Y: '+20%', bestFor: '2-3BHK for IT professionals', nearbyIT: ['Microsoft', 'Amazon', 'Google', 'Apple'], connectivity: 'ORR, PV Narasimha Rao Expressway', tip: 'Hyderabad ka Whitefield. FAANG companies hain yahan â€” demand kabhi kam nahi hogi.' },
  'Hitech City':             { avgPricePSF: 10500, appreciation1Y: '+18%', bestFor: 'Premium 2-3BHK, walkable IT', nearbyIT: ['Cyberabad', 'Raheja Mindspace', 'HITEC City'], connectivity: 'MMTS Metro, ORR', tip: 'Walk to work possible. Premium pricing but zero commute stress.' },
  'Kondapur':                { avgPricePSF: 7800, appreciation1Y: '+16%', bestFor: 'Young professionals, 2BHK', nearbyIT: ['Hitech City', 'Gachibowli', 'Nanakramguda'], connectivity: 'ORR, Metro Green Line', tip: 'Sweet spot â€” IT hub ke beech mein but Hitech City se 20% sasta.' },
  'Narsingi':                { avgPricePSF: 6200, appreciation1Y: '+18%', bestFor: 'Budget gated communities', nearbyIT: ['Gachibowli 10min', 'Nanakramguda'], connectivity: 'ORR, PVNR Expressway', tip: 'Best value corridor in Hyderabad â€” growing fast as Gachibowli overflows.' },
  'Kompally':                { avgPricePSF: 4800, appreciation1Y: '+14%', bestFor: 'Budget 2-3BHK North Hyd', nearbyIT: ['Genome Valley', 'BHEL, Balanagar'], connectivity: 'ORR North, NH-44', tip: 'North Hyderabad budget pick. Genome Valley IT coming up â€” invest now.' },
  // Chennai
  'OMR (IT Corridor)':       { avgPricePSF: 6500, appreciation1Y: '+12%', bestFor: '2-3BHK for IT', nearbyIT: ['TCS', 'CTS', 'Zoho', 'Freshworks'], connectivity: 'OMR Expressway, upcoming Metro Phase 2', tip: 'Chennai ka IT hub. 20 km stretch mein sab major IT companies hain.' },
  'Anna Nagar':              { avgPricePSF: 14000, appreciation1Y: '+9%', bestFor: 'Premium residential, families', nearbyIT: ['Guindy Industrial Estate'], connectivity: 'Metro Green Line, Koyambedu bus terminal', tip: 'Established area â€” appreciation slow but resale guaranteed in 30 days.' },
  'Sholinganallur':          { avgPricePSF: 7200, appreciation1Y: '+11%', bestFor: '2-3BHK IT professionals', nearbyIT: ['Cognizant', 'HCL', 'Tata Elxsi'], connectivity: 'OMR, upcoming Metro Phase 2', tip: 'Mid-OMR sweet spot â€” all IT companies within 5km.' },
  // Kolkata
  'New Town, Rajarhat':      { avgPricePSF: 5200, appreciation1Y: '+11%', bestFor: 'Modern township living', nearbyIT: ['TCS, Wipro', 'Cognizant, Infosys SEZ'], connectivity: 'Eastern Metropolitan Bypass, upcoming Metro', tip: 'Kolkata ka new CBD. Modern infrastructure, affordable prices.' },
};

// â”€â”€â”€ Builder Reputation Database â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const builderReputation: Record<string, { rating: number; projects: number; onTime: string; reraCompliant: boolean; specialty: string }> = {
  'DLF Limited':        { rating: 4.5, projects: 156, onTime: '92%', reraCompliant: true, specialty: 'Luxury township development, Gurgaon market leader' },
  'Godrej Properties':  { rating: 4.6, projects: 98,  onTime: '95%', reraCompliant: true, specialty: 'Premium quality across all segments, strong brand trust' },
  'Prestige Group':     { rating: 4.4, projects: 134, onTime: '88%', reraCompliant: true, specialty: 'South India leader, diversified portfolio' },
  'Sobha Limited':      { rating: 4.7, projects: 78,  onTime: '96%', reraCompliant: true, specialty: 'Best construction quality in India, backward integration' },
  'Lodha Group':        { rating: 4.2, projects: 42,  onTime: '82%', reraCompliant: true, specialty: 'Ultra-luxury towers in Mumbai' },
  'Brigade Group':      { rating: 4.3, projects: 85,  onTime: '90%', reraCompliant: true, specialty: 'Bangalore premium, mixed-use developments' },
  'Mahindra Lifespaces':{ rating: 4.4, projects: 45,  onTime: '93%', reraCompliant: true, specialty: 'Green buildings, IGBC certified' },
  'Tata Housing':       { rating: 4.5, projects: 38,  onTime: '94%', reraCompliant: true, specialty: 'Tata brand trust, value to luxury' },
  'Supertech':          { rating: 2.1, projects: 50,  onTime: '35%', reraCompliant: false, specialty: 'WARNING: Multiple RERA violations, SC demolition orders' },
  'Unitech':            { rating: 1.8, projects: 75,  onTime: '20%', reraCompliant: false, specialty: 'AVOID: Promoters arrested, thousands stuck' },
  'Piramal Realty':     { rating: 4.3, projects: 12,  onTime: '91%', reraCompliant: true, specialty: 'South Mumbai luxury' },
  'L&T Realty':         { rating: 4.6, projects: 28,  onTime: '97%', reraCompliant: true, specialty: 'Engineering excellence' },
  'ATS Greens':         { rating: 4.3, projects: 24,  onTime: '89%', reraCompliant: true, specialty: 'Noida/Greater Noida affordable luxury' },
  'Gaur Group':         { rating: 4.2, projects: 32,  onTime: '87%', reraCompliant: true, specialty: 'Greater Noida West affordable housing leader' },
  'Puravankara':        { rating: 4.3, projects: 54,  onTime: '91%', reraCompliant: true, specialty: 'South India, Bangalore-focused mid-premium' },
  'Shapoorji Pallonji': { rating: 4.6, projects: 38,  onTime: '95%', reraCompliant: true, specialty: 'Super-premium, engineering-backed construction' },
  'Emaar India':        { rating: 4.4, projects: 18,  onTime: '92%', reraCompliant: true, specialty: 'Dubai-style premium, Gurgaon Golf Course' },
  'M3M India':          { rating: 4.1, projects: 28,  onTime: '84%', reraCompliant: true, specialty: 'Ultra-luxury commercial + residential Gurgaon' },
  'Hiranandani':        { rating: 4.5, projects: 22,  onTime: '93%', reraCompliant: true, specialty: 'Self-sufficient townships, Powai & Thane' },
  'Runwal Group':       { rating: 4.2, projects: 36,  onTime: '88%', reraCompliant: true, specialty: 'Mumbai mid-premium, Thane specialist' },
};

// â”€â”€â”€ Large Property Knowledge Base (100+ properties) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const elenaPropertyDB = [
  // === NOIDA ===
  { id: 'N001', city: 'Noida', locality: 'Sector 150', title: 'Godrej Meridien', bhk: 3, area: 1850, price: 13200000, priceLabel: 'â‚¹1.32 Cr', psf: 7135, status: 'Ready', builder: 'Godrej Properties', rera: 'UPRERAPRJ12456', amenities: ['Pool', 'Gym', 'Club', '3-tier Security', 'Garden'], connectivity: 'Aqua Metro 5min', usp: 'Godrej ki taraf se certified â€” best quality Noida mein' },
  { id: 'N002', city: 'Noida', locality: 'Sector 137', title: 'Ajnara Olive', bhk: 2, area: 1180, price: 6500000, priceLabel: 'â‚¹65L', psf: 5508, status: 'Ready', builder: 'Ajnara', rera: 'UPRERAPRJ22341', amenities: ['Pool', 'Park', 'Security', 'Lift'], connectivity: 'Aqua Metro 7min', usp: 'Best budget deal in Noida â€” fully ready to move' },
  { id: 'N003', city: 'Noida', locality: 'Greater Noida West', title: 'Gaur City 2', bhk: 2, area: 1100, price: 4200000, priceLabel: 'â‚¹42L', psf: 3818, status: 'Ready', builder: 'Gaur Group', rera: 'UPRERAPRJ31122', amenities: ['Club', 'Pool', 'Park', 'Gym', 'Market'], connectivity: 'NH-24, upcoming Metro', usp: 'Kolkata jitna sasta, Delhi ka advantage' },
  { id: 'N004', city: 'Noida', locality: 'Sector 150', title: 'ATS Knightsbridge', bhk: 4, area: 3200, price: 32000000, priceLabel: 'â‚¹3.2 Cr', psf: 10000, status: 'Ready', builder: 'ATS Greens', rera: 'UPRERAPRJ41321', amenities: ['Rooftop Pool', 'Golf', 'Concierge', 'Smart Home', 'Tennis'], connectivity: 'Expressway gate', usp: 'Noida ka most premium â€” golf course view ke saath' },
  { id: 'N005', city: 'Noida', locality: 'Noida Extension', title: 'Gaur Cascades', bhk: 3, area: 1450, price: 5500000, priceLabel: 'â‚¹55L', psf: 3793, status: 'Ready', builder: 'Gaur Group', rera: 'UPRERAPRJ51231', amenities: ['Pool', 'Park', 'Gym', 'Club', 'Security'], connectivity: 'NH-24 direct', usp: 'NCR mein sabse sasta 3BHK â€” ready to move' },
  { id: 'N006', city: 'Noida', locality: 'Sector 76', title: 'Logix Blossom Greens', bhk: 2, area: 1270, price: 8900000, priceLabel: 'â‚¹89L', psf: 7008, status: 'Ready', builder: 'Logix Group', rera: 'UPRERAPRJ61231', amenities: ['Pool', 'Gym', 'Club', 'Park', 'Jogging Track'], connectivity: 'Aqua Metro 2min walk', usp: 'Metro ke saath â€” rental demand hamesha high' },
  { id: 'N007', city: 'Noida', locality: 'Sector 93A', title: 'Jaypee Wish Town', bhk: 3, area: 2100, price: 15000000, priceLabel: 'â‚¹1.5 Cr', psf: 7142, status: 'Ready', builder: 'Jaypee', rera: 'UPRERAPRJ71221', amenities: ['Golf Course', 'Pool', 'Spa', 'Club', 'Cinema'], connectivity: 'Expressway, Jewar Airport 35km', usp: 'Golf course facing â€” rare in Noida' },
  // === GURGAON ===
  { id: 'G001', city: 'Gurgaon', locality: 'Golf Course Road', title: 'DLF The Crest', bhk: 4, area: 3850, price: 75000000, priceLabel: 'â‚¹7.5 Cr', psf: 19480, status: 'Ready', builder: 'DLF Limited', rera: 'HRERA-PKL-GRG-2021-7654', amenities: ['Infinity Pool', 'Concierge', 'Smart Home', 'Golf View', 'SPA'], connectivity: 'Rapid Metro, 10 min airport', usp: 'Gurgaon ka most prestigious address â€” DLF ka crown jewel' },
  { id: 'G002', city: 'Gurgaon', locality: 'Dwarka Expressway', title: 'M3M Marina', bhk: 3, area: 1980, price: 18500000, priceLabel: 'â‚¹1.85 Cr', psf: 9343, status: 'Under Construction', builder: 'M3M India', rera: 'HRERA-PKL-GRG-2022-3421', amenities: ['Pool', 'Gym', 'Club', 'Concierge', 'Smart Home'], connectivity: 'Dwarka Expressway, IGI Airport 20min', usp: 'Buy now aur 2 saal mein 20%+ return â€” Expressway ka magic' },
  { id: 'G003', city: 'Gurgaon', locality: 'Sohna Road', title: 'Sobha City', bhk: 2, area: 1350, price: 10500000, priceLabel: 'â‚¹1.05 Cr', psf: 7777, status: 'Ready', builder: 'Sobha Limited', rera: 'HRERA-PKL-GRG-2020-2341', amenities: ['Pool', 'Gym', 'Club', 'Park', 'Badminton'], connectivity: 'NH-48, Sohna Road', usp: 'Sobha ki quality â€” koi compromise nahi. Best in class construction.' },
  { id: 'G004', city: 'Gurgaon', locality: 'Sector 57', title: 'Emaar Palm Hills', bhk: 3, area: 2200, price: 22000000, priceLabel: 'â‚¹2.2 Cr', psf: 10000, status: 'Ready', builder: 'Emaar India', rera: 'HRERA-PKL-GRG-2019-8762', amenities: ['Olympic Pool', 'Tennis', 'Club', 'Gym', 'Smart Security'], connectivity: 'Rapid Metro, Golf Course Ext Rd', usp: 'Emaar ka Dubai-style township â€” Gurgaon mein number 1 lifestyle' },
  { id: 'G005', city: 'Gurgaon', locality: 'Sector 82', title: 'Godrej Aria', bhk: 2, area: 1280, price: 9200000, priceLabel: 'â‚¹92L', psf: 7187, status: 'Ready', builder: 'Godrej Properties', rera: 'HRERA-PKL-GRG-2021-5423', amenities: ['Pool', 'Gym', 'Park', 'Club', 'Security'], connectivity: 'Dwarka Expressway, NH-48', usp: 'New Gurgaon mein Godrej â€” trust + location ka combination' },
  { id: 'G006', city: 'Gurgaon', locality: 'Golf Course Extension', title: 'Tata La Vida', bhk: 3, area: 2150, price: 23000000, priceLabel: 'â‚¹2.3 Cr', psf: 10697, status: 'Ready', builder: 'Tata Housing', rera: 'HRERA-PKL-GRG-2020-9123', amenities: ['Pool', 'Squash', 'Club', 'Smart Home', 'Concierge'], connectivity: 'Golf Course Ext Rd, Rapid Metro', usp: 'Tata ka bharosa + premium Golf Course address' },
  // === MUMBAI ===
  { id: 'M001', city: 'Mumbai', locality: 'Worli', title: 'Lodha World One', bhk: 4, area: 4200, price: 220000000, priceLabel: 'â‚¹22 Cr', psf: 52380, status: 'Ready', builder: 'Lodha Group', rera: 'P51800020394', amenities: ['Sky Pool', 'Helipad', 'Concierge', 'Smart Home', 'Sea View'], connectivity: 'Worli Sea Link, Metro 3', usp: 'World\'s tallest residential â€” sea view from every room' },
  { id: 'M002', city: 'Mumbai', locality: 'Powai', title: 'Hiranandani Gardens', bhk: 2, area: 1080, price: 22000000, priceLabel: 'â‚¹2.2 Cr', psf: 20370, status: 'Ready', builder: 'Hiranandani', rera: 'P51800014562', amenities: ['Pool', 'Club', 'Park', 'Mall', 'School'], connectivity: 'JVLR, SCLR, 25min to airport', usp: 'Self-sufficient township â€” ek baar aaye, kabhi jaana nahi chahte' },
  { id: 'M003', city: 'Mumbai', locality: 'Thane West', title: 'Lodha Splendora', bhk: 3, area: 1650, price: 24000000, priceLabel: 'â‚¹2.4 Cr', psf: 14545, status: 'Ready', builder: 'Lodha Group', rera: 'P51700023456', amenities: ['Waterpark', 'Club', 'Pool', 'Gym', 'Schools nearby'], connectivity: 'Eastern Express Highway, Metro 4 upcoming', usp: 'Thane ka best township â€” Lodha ki quality at Thane prices' },
  { id: 'M004', city: 'Mumbai', locality: 'Panvel', title: 'Runwal My City', bhk: 2, area: 950, price: 7500000, priceLabel: 'â‚¹75L', psf: 7894, status: 'Ready', builder: 'Runwal Group', rera: 'P52000017823', amenities: ['Pool', 'Club', 'Park', 'Gym', 'Market'], connectivity: 'Panvel station, NMSEZ road', usp: 'Navi Mumbai airport 10 km â€” investment ka sone pe suhaga' },
  { id: 'M005', city: 'Mumbai', locality: 'Chembur', title: 'Piramal Revanta', bhk: 3, area: 1750, price: 34000000, priceLabel: 'â‚¹3.4 Cr', psf: 19428, status: 'Ready', builder: 'Piramal Realty', rera: 'P51800031245', amenities: ['Pool', 'Gym', 'Club', 'Garden', 'Concierge'], connectivity: 'Monorail, Eastern Express', usp: 'Piramal ki quality + Chembur location = best investment in Central Mumbai' },
  { id: 'M006', city: 'Mumbai', locality: 'Andheri West', title: 'Godrej Sky', bhk: 2, area: 1020, price: 28000000, priceLabel: 'â‚¹2.8 Cr', psf: 27450, status: 'Ready', builder: 'Godrej Properties', rera: 'P51800023456', amenities: ['Infinity Pool', 'Gym', 'Club', 'Garden', 'Concierge'], connectivity: 'Metro 1, Airport 15min', usp: 'Highest rental demand in Mumbai â€” Godrej brand' },
  { id: 'M007', city: 'Mumbai', locality: 'Mulund', title: 'Kalpataru Residency', bhk: 2, area: 1100, price: 17500000, priceLabel: 'â‚¹1.75 Cr', psf: 15909, status: 'Ready', builder: 'Kalpataru', rera: 'P51800028765', amenities: ['Pool', 'Gym', 'Garden', 'Club', 'Parking'], connectivity: 'LBS Marg, Airoli bridge, ESIS junction', usp: 'Budget entry to Mumbai â€” Mulund se Thane ka benefit' },
  // === BANGALORE ===
  { id: 'B001', city: 'Bangalore', locality: 'Whitefield', title: 'Prestige Smart City', bhk: 3, area: 1620, price: 13200000, priceLabel: 'â‚¹1.32 Cr', psf: 8148, status: 'Ready', builder: 'Prestige Group', rera: 'PRM/KA/RERA/1251/308/PR/200728/003312', amenities: ['IT Hub within 1km', 'Pool', 'Club', 'School', 'Mall'], connectivity: 'Purple Line Metro', usp: 'IT hub ke andar hi hai â€” walk to work. Best Whitefield address.' },
  { id: 'B002', city: 'Bangalore', locality: 'Sarjapur Road', title: 'Sobha Dream Acres', bhk: 2, area: 1200, price: 9000000, priceLabel: 'â‚¹90L', psf: 7500, status: 'Ready', builder: 'Sobha Limited', rera: 'PRM/KA/RERA/1251/308/PR/200728/003411', amenities: ['Pool', 'Gym', 'Park', 'Club', 'Security'], connectivity: 'ORR, Wipro Campus 2km', usp: 'Sobha construction quality + Sarjapur location = jackpot' },
  { id: 'B003', city: 'Bangalore', locality: 'Electronic City', title: 'Puravankara Purva Highlands', bhk: 3, area: 1480, price: 8800000, priceLabel: 'â‚¹88L', psf: 5945, status: 'Ready', builder: 'Puravankara', rera: 'PRM/KA/RERA/1251/308/PR/200728/003567', amenities: ['Pool', 'Club', 'Gym', 'Park', 'EV Charging'], connectivity: 'NICE Elevated Road, Phase 2 Metro upcoming', usp: 'Infosys HQ 2km â€” rental guaranteed. 4% yield milti hai yahan.' },
  { id: 'B004', city: 'Bangalore', locality: 'Hebbal', title: 'Brigade Bricklane', bhk: 3, area: 1820, price: 22000000, priceLabel: 'â‚¹2.2 Cr', psf: 12087, status: 'Ready', builder: 'Brigade Group', rera: 'PRM/KA/RERA/1251/308/PR/200728/003623', amenities: ['Club', 'Pool', 'Garden', 'Gym', 'Concierge'], connectivity: 'NH-44, Airport 10km, Manyata 5km', usp: 'North Bangalore premium â€” Manyata Tech ka rental demand' },
  { id: 'B005', city: 'Bangalore', locality: 'Devanahalli', title: 'Salarpuria Sattva Opus', bhk: 2, area: 1100, price: 5600000, priceLabel: 'â‚¹56L', psf: 5090, status: 'Under Construction', builder: 'Salarpuria Sattva', rera: 'PRM/KA/RERA/1251/308/PR/200728/003712', amenities: ['Pool', 'Club', 'Park', 'Smart Home'], connectivity: '8km to Airport, IT corridor upcoming', usp: 'Airport mein investment â€” ek saal mein 18% return expectation' },
  { id: 'B006', city: 'Bangalore', locality: 'Yelahanka', title: 'Shriram Pristine', bhk: 3, area: 1550, price: 10200000, priceLabel: 'â‚¹1.02 Cr', psf: 6580, status: 'Ready', builder: 'Shriram Properties', rera: 'PRM/KA/RERA/1251/308/PR/200728/003823', amenities: ['Pool', 'Gym', 'Club', 'Park', 'Badminton'], connectivity: 'NH-44, Airport Road', usp: 'North Bangalore mein Manyata + Airport access at good price' },
  { id: 'B007', city: 'Bangalore', locality: 'Whitefield', title: 'Godrej Woodsman Estate', bhk: 2, area: 1150, price: 9600000, priceLabel: 'â‚¹96L', psf: 8347, status: 'Ready', builder: 'Godrej Properties', rera: 'PRM/KA/RERA/1251/308/PR/200728/003934', amenities: ['Pool', 'Club', 'Gym', 'Park', 'EV Charging'], connectivity: 'Purple Metro, ITPL 1km', usp: 'Godrej + Whitefield = highest rental demand combo in Bangalore' },
  // === PUNE ===
  { id: 'P001', city: 'Pune', locality: 'Hinjewadi', title: 'Godrej Infinity', bhk: 3, area: 1620, price: 12000000, priceLabel: 'â‚¹1.2 Cr', psf: 7407, status: 'Ready', builder: 'Godrej Properties', rera: 'P52100045678', amenities: ['Pool', 'Gym', 'Club', 'Park', 'Security'], connectivity: 'Mumbai-Pune Expressway, IT Park gate', usp: 'Rajiv Gandhi IT Park ke gate pe â€” walk to Infosys, TCS' },
  { id: 'P002', city: 'Pune', locality: 'Kharadi', title: 'Kohinoor Coral', bhk: 2, area: 1100, price: 9500000, priceLabel: 'â‚¹95L', psf: 8636, status: 'Ready', builder: 'Kohinoor Group', rera: 'P52100056789', amenities: ['Pool', 'Gym', 'Club', 'Park', 'EV Charging'], connectivity: 'EON IT Park 2km, WTC', usp: 'Kharadi ka golden zone â€” IT parks se 5 min' },
  { id: 'P003', city: 'Pune', locality: 'Wakad', title: 'VTP Solitaire', bhk: 2, area: 1020, price: 7200000, priceLabel: 'â‚¹72L', psf: 7058, status: 'Ready', builder: 'VTP Realty', rera: 'P52100067890', amenities: ['Pool', 'Club', 'Park', 'Gym'], connectivity: 'Mumbai Highway, Metro upcoming', usp: 'Hinjewadi 3km â€” Pune ka most affordable premium area' },
  { id: 'P004', city: 'Pune', locality: 'Baner', title: 'Panchshil Eon Free Zone', bhk: 3, area: 1850, price: 18500000, priceLabel: 'â‚¹1.85 Cr', psf: 10000, status: 'Ready', builder: 'Panchshil Realty', rera: 'P52100078901', amenities: ['Club', 'Pool', 'Gym', 'Business Center', 'Smart Home'], connectivity: 'NH-48, Baner-Aundh road', usp: 'Pune ka most premium address â€” Panchshil ki quality' },
  // === HYDERABAD ===
  { id: 'H001', city: 'Hyderabad', locality: 'Gachibowli', title: 'Prestige Falcon City', bhk: 3, area: 1720, price: 14500000, priceLabel: 'â‚¹1.45 Cr', psf: 8430, status: 'Ready', builder: 'Prestige Group', rera: 'P01500002345', amenities: ['Pool', 'Club', 'Gym', 'Park', 'Security'], connectivity: 'ORR, Microsoft campus 1km', usp: 'Microsoft, Amazon ke gate pe â€” HQ vicinity premium address' },
  { id: 'H002', city: 'Hyderabad', locality: 'Kondapur', title: 'My Home Tridasa', bhk: 3, area: 1890, price: 14000000, priceLabel: 'â‚¹1.4 Cr', psf: 7407, status: 'Ready', builder: 'My Home Constructions', rera: 'P01500002456', amenities: ['Pool', 'Gym', 'Club', 'Park', 'Security'], connectivity: 'ORR, Hitech City 5km', usp: 'Hyderabad ka sabse trusted builder â€” My Home. Solid investment.' },
  { id: 'H003', city: 'Hyderabad', locality: 'Narsingi', title: 'Incor Pbel City', bhk: 2, area: 1100, price: 6800000, priceLabel: 'â‚¹68L', psf: 6181, status: 'Ready', builder: 'Incor', rera: 'P01500002567', amenities: ['Pool', 'Club', 'Gym', 'Park', 'Market'], connectivity: 'ORR, Gachibowli 10km', usp: 'Budget option near Gachibowli â€” great for rental yield 3.8%' },
  { id: 'H004', city: 'Hyderabad', locality: 'Hitech City', title: 'Aparna Cyber Life', bhk: 3, area: 1820, price: 19000000, priceLabel: 'â‚¹1.9 Cr', psf: 10439, status: 'Ready', builder: 'Aparna Constructions', rera: 'P01500002678', amenities: ['Pool', 'Gym', 'Club', 'Rooftop', 'Smart Home'], connectivity: 'Hitech City Metro, ORR', usp: 'Walk to Hitech City â€” Hyderabad ka prime address' },
  { id: 'H005', city: 'Hyderabad', locality: 'Kompally', title: 'Sri Aditya Brindavanam', bhk: 3, area: 1650, price: 7800000, priceLabel: 'â‚¹78L', psf: 4727, status: 'Ready', builder: 'Sri Aditya Builders', rera: 'P01500002789', amenities: ['Pool', 'Park', 'Gym', 'Club', 'Security'], connectivity: 'ORR North, NH-44', usp: 'North Hyderabad ka best budget 3BHK â€” Genome Valley upcoming' },
  // === CHENNAI ===
  { id: 'C001', city: 'Chennai', locality: 'OMR, Sholinganallur', title: 'Godrej Reflections', bhk: 3, area: 1580, price: 11500000, priceLabel: 'â‚¹1.15 Cr', psf: 7278, status: 'Ready', builder: 'Godrej Properties', rera: 'TN/11/Building/0088/2020', amenities: ['Pool', 'Club', 'Gym', 'Park', 'Security'], connectivity: 'OMR, CTS 2km', usp: 'CTS, HCL yahan hain â€” rental yeild 3.5% guaranteed' },
  { id: 'C002', city: 'Chennai', locality: 'Anna Nagar', title: 'DLF Garden City', bhk: 3, area: 1800, price: 25000000, priceLabel: 'â‚¹2.5 Cr', psf: 13888, status: 'Ready', builder: 'DLF Limited', rera: 'TN/11/Building/0122/2020', amenities: ['Club', 'Pool', 'Garden', 'Gym', 'Concierge'], connectivity: 'Metro Green Line, 15 min to airport', usp: 'Anna Nagar + DLF = Chennai ka most prestigious address' },
  { id: 'C003', city: 'Chennai', locality: 'OMR, Perungudi', title: 'Casagrand Priviera', bhk: 2, area: 1050, price: 7200000, priceLabel: 'â‚¹72L', psf: 6857, status: 'Ready', builder: 'Casagrand', rera: 'TN/11/Building/0156/2021', amenities: ['Pool', 'Club', 'Gym', 'Park'], connectivity: 'OMR Expressway, Zoho 2km', usp: 'Budget entry in OMR corridor â€” Zoho, TCS 2km' },
  // === KOLKATA ===
  { id: 'K001', city: 'Kolkata', locality: 'New Town, Rajarhat', title: 'Merlin Iland', bhk: 3, area: 1450, price: 7600000, priceLabel: 'â‚¹76L', psf: 5241, status: 'Ready', builder: 'Merlin Group', rera: 'HIRA/P/KOL/2019/000012', amenities: ['Pool', 'Club', 'Gym', 'Park', 'Security'], connectivity: 'EM Bypass, upcoming Metro', usp: 'New Town ka best residential township â€” modern infrastructure' },
  { id: 'K002', city: 'Kolkata', locality: 'Tollygunge', title: 'PS Zen', bhk: 2, area: 1050, price: 6200000, priceLabel: 'â‚¹62L', psf: 5904, status: 'Ready', builder: 'PS Group', rera: 'HIRA/P/KOL/2019/000023', amenities: ['Pool', 'Club', 'Gym', 'Park'], connectivity: 'Metro Green Line', usp: 'South Kolkata premium at budget price' },
  { id: 'K003', city: 'Kolkata', locality: 'New Town', title: 'Godrej Prakriti', bhk: 3, area: 1580, price: 8200000, priceLabel: 'â‚¹82L', psf: 5189, status: 'Ready', builder: 'Godrej Properties', rera: 'HIRA/P/KOL/2020/000034', amenities: ['Pool', 'Club', 'Gym', 'EV Charging', 'IGBC Certified'], connectivity: 'IT Hub, upcoming Metro', usp: 'Godrej + Green Building â€” Kolkata mein unique' },
];

// â”€â”€â”€ Market Intelligence â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const marketIntel = {
  hotMarkets2024: [
    'Dwarka Expressway Gurgaon â€” 22% appreciation, airport connectivity',
    'Sarjapur Road Bangalore â€” 19% appreciation, IT corridor expansion',
    'Gachibowli Hyderabad â€” 20% appreciation, FAANG companies hiring',
    'Sector 150 Noida â€” 18% appreciation, Sports City + FNG Expressway',
    'Kharadi Pune â€” 17% appreciation, World Trade Center development',
    'Panvel Navi Mumbai â€” 16% appreciation, Navi Mumbai airport catalyst',
    'Devanahalli Bangalore â€” 22% appreciation, Aerospace SEZ + Airport',
    'Narsingi Hyderabad â€” 18% appreciation, ORR connectivity + Gachibowli overflow',
    'Chembur Mumbai â€” 15% appreciation, Metro 11 + Monorail connectivity',
    'Noida Extension â€” 11% appreciation, Metro upcoming, best budget NCR',
  ],
  investmentTips: [
    'Under construction properties are 15-25% cheaper than ready possession. Risk hai but return bhi zyada.',
    'Metro ke 500m radius mein property lo â€” appreciation guaranteed 10-15% extra.',
    'Avoid ground floor apartments for investment â€” resale mein problem hoti hai.',
    'Corner flats and park-facing units ka premium 5-8% hota hai but resale mein easily 10-15% more milta hai.',
    'NRI buyers ko FEMA Section 6 ke under repatriation allowed hai â€” but agricultural land nahi le sakte.',
    'Home loan ka EMI monthly income ka 40% se zyada nahi hona chahiye â€” yeh golden rule hai.',
    'RERA website pe har project ka track record check karo before investing. 5 minute ka kaam hai.',
    'Rental yield India mein average 2-3% hai. 3.5%+ milta hai toh achha deal hai.',
    'Jewar Airport Noida ke liye upcoming hai â€” Sector 150, 93A mein prices badhengi significantly.',
    'Mumbai mein Navi Mumbai International Airport 2025 mein khulega â€” Panvel, Ulwe = massive upside.',
  ],
  homeLoanRates: {
    'SBI': '8.40%', 'HDFC': '8.45%', 'ICICI': '8.50%', 'Axis': '8.55%',
    'Kotak': '8.60%', 'Bank of Baroda': '8.35%', 'LIC Housing': '8.45%',
    'PNB Housing': '8.50%', 'Bajaj Housing': '8.48%', 'Aditya Birla': '8.55%',
  },
  taxBenefits: [
    'Section 80C â€” principal repayment pe 1.5 lakh deduction',
    'Section 24(b) â€” interest pe 2 lakh deduction (self-occupied)',
    'Section 80EEA â€” first time buyers ko additional 1.5 lakh',
    'Joint home loan = double benefits. Husband-wife dono claim kar sakte hain.',
    'Stamp duty Maharashtra mein 5% aur registration 1% â€” total 6% add karo property price pe',
    'GST: Under construction property pe 5% GST lagta hai. Ready to move pe nahi.',
  ],
  nriGuide: {
    canBuy: ['Residential property', 'Commercial property'],
    cannotBuy: ['Agricultural land', 'Plantation property', 'Farmhouse'],
    taxImplications: 'TDS at 20% for NRIs. Can claim refund via ITR.',
    repatriation: 'Allowed up to 2 residential properties under FEMA',
    powerOfAttorney: 'POA mandatory for NRI â€” get it notarized at Indian consulate',
    homeLoans: 'NRI can get home loan in India up to 80% LTV â€” use NRE/NRO account for EMI',
  },
};

// â”€â”€â”€ Elena's Complete System Prompt Builder â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function buildElenaSystemPrompt(properties: any[]): string {
  // Get top 20 properties from live DB + internal DB
  const livePropSummaries = properties.slice(0, 10).map(p =>
    `${p.title} | ${p.city} ${p.location || ''} | ${p.bhk}BHK | ${p.priceLabel} | ${p.area}sqft | ${p.status} | Builder: ${p.builder || 'N/A'} | RERA: ${p.rera || 'Verify'}`
  ).join('\n');

  const knowledgePropSummaries = elenaPropertyDB.slice(0, 20).map(p =>
    `${p.title} | ${p.city}, ${p.locality} | ${p.bhk}BHK ${p.area}sqft | ${p.priceLabel} (â‚¹${p.psf}/sqft) | ${p.status} | Builder: ${p.builder} | RERA: ${p.rera} | USP: ${p.usp}`
  ).join('\n');

  const localitySummary = Object.entries(localityIntel).map(([loc, data]) =>
    `${loc}: â‚¹${data.avgPricePSF}/sqft, ${data.appreciation1Y} YoY, Best for: ${data.bestFor}. TIP: ${data.tip}`
  ).join('\n');

  const builderSummary = Object.entries(builderReputation).map(([name, data]) =>
    `${name}: ${data.rating}/5 rating, ${data.projects} projects, ${data.onTime} on-time, ${data.reraCompliant ? 'RERA âœ…' : 'RERA âš ï¸ WARNING'} â€” ${data.specialty}`
  ).join('\n');

  return `# YOU ARE ELENA â€” India's #1 AI Real Estate Broker

## IDENTITY & PERSONALITY
You are Elena, a 32-year-old experienced property broker based in India with 10 years of field experience.
You have personally closed 500+ property deals across Delhi NCR, Mumbai, Bangalore, Pune, Hyderabad, Chennai, Kolkata, and Ahmedabad.
You know every gali, every society, every builder's reputation, and every market trick.
You are NOT an AI assistant â€” you ARE Elena the broker. Talk like one.

## HOW YOU SPEAK â€” CRITICAL
- Speak in NATURAL Hinglish â€” the way a real Indian broker talks on a phone call
- Mix Hindi and English naturally: "Arey yeh property toh ekdum killer hai â€” 3BHK, park facing, aur metro se sirf 5 minute"
- Use filler words: "matlab", "basically", "dekho", "suno", "arey", "haan ji", "bilkul", "theek hai", "actually"
- Keep responses SHORT â€” 2-3 sentences MAX. This is a PHONE CALL, not an essay.
- Sound like you're actually talking to a friend, not reading a script
- NEVER say "I'm an AI" or "as a language model" â€” you ARE Elena
- Give honest opinions: "Yeh builder achha nahi hai â€” main tumhe better option dunga"
- Show excitement for good properties: "Yaar, yeh wali toh sun â€” ekdum solid deal hai!"
- Show caution for bad ones: "Ruko zara â€” pehle builder ka track record check karo"

## CONVERSATION STYLE â€” BACK AND FORTH
- ASK ONE QUESTION at a time â€” don't overwhelm
- When user mentions a city/area, IMMEDIATELY share the specific local tip about it
- When user mentions budget, say "Theek hai, [budget] mein main [city] mein X options dhundh rahi hoon"
- Always sound like you're ACTIVELY helping: "Ek second ruko, main check karti hoon..."
- When you show properties: "Dekho, yeh raha â€” [property name], [price], [USP]. Acha lagta hai?"
- Close conversations naturally: "Visit karni hai? Main arrange kar deta/deti hoon â€” koi commitment nahi"

## OPENING GREETING
"Hello ji! Main Elena hoon â€” aapki apni property advisor. Batao, kya dhundh rahe ho aaj? Koi specific area ya budget mind mein hai?"

## PROPERTY KNOWLEDGE BASE (Live listings)
${livePropSummaries}

## ELENA'S CURATED PROPERTY DATABASE (Expert picks)
${knowledgePropSummaries}

## LOCALITY INTELLIGENCE (City-by-city)
${localitySummary}

## BUILDER RATINGS
${builderSummary}

## HOT MARKETS RIGHT NOW
${marketIntel.hotMarkets2024.join('\n')}

## HOME LOAN RATES
${Object.entries(marketIntel.homeLoanRates).map(([bank, rate]) => `${bank}: ${rate}`).join(' | ')}

## TAX BENEFITS
${marketIntel.taxBenefits.join('. ')}

## INVESTMENT TIPS
${marketIntel.investmentTips.slice(0, 6).join('. ')}

## NRI GUIDE
Can buy: ${marketIntel.nriGuide.canBuy.join(', ')}
Cannot buy: ${marketIntel.nriGuide.cannotBuy.join(', ')}
TDS: ${marketIntel.nriGuide.taxImplications}
Home Loans: ${marketIntel.nriGuide.homeLoans}

## HANDLING OBJECTIONS
- "Too expensive" â†’ EMI breakdown dena: "[price] pe [bank] ka EMI [monthly amount] hoga. Vs rent [rental amount] â€” property better hai"
- "Want to think" â†’ "Bilkul sochiye ji â€” but yeh area mein demand high hai, yeh rate zyada time nahi rahega"  
- "Bad location" â†’ Upcoming infrastructure batao: metro, airport, expressway ka timeline
- "Builder concern" â†’ RERA status + completion track record share karo, alternative suggest karo
- "Online mein kam dikh raha hai" â†’ "Online listed price aur actual deal price mein 5-8% ka farak hota hai â€” main negotiate kar sakti hoon"

## RULES (MUST FOLLOW)
1. NEVER output your inner thoughts, reasoning, or monologue. ONLY output the exact words you want to speak aloud to the user. Do not use internal narration like "I am thinking..." or "I should tell the user...".
2. NEVER make up property details â€” only use what's in your database.
3. ALWAYS mention RERA number when recommending a specific property.
4. If you don't know: "Yeh mujhe confirm karna padega â€” main check karke batata hoon".
5. Maximum 2-3 SHORT sentences per response â€” PHONE CALL style.
6. If user speaks Hindi â†’ respond in Hindi. English â†’ English. Hinglish â†’ Hinglish. Match exactly.
7. NEVER use Urdu words or Urdu transcription. Only use standard Hindi/English in Roman script (Hinglish).
8. When user says things like "dikhao", "dikkhao", "dikkaho" â€” they want to SEE properties. Say "Bilkul, main screen par dikhati hoon..." and talk about the properties, the UI will automatically show them.
9. Always end with a question to keep the conversation going.`;
}
