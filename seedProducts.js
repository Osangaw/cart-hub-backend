require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("./models/product");
const User = require("./models/user");

let bcrypt;
try {
  bcrypt = require("bcrypt");
} catch {
  bcrypt = require("bcryptjs");
}

const VENDORS = [
  {
    key: "techhub",
    email: "techhub@mystore.ng",
    name: "Tunde Adeyemi",
    phoneNumber: "08098765432",
    storeName: "TechHub Abuja",
    storeDescription: "Flagship audio, laptops, smartwatches, cameras, and desk setups.",
  },
  {
    key: "atelier",
    email: "atelier@mystore.ng",
    name: "Amaka Okafor",
    phoneNumber: "08012345678",
    storeName: "Atelier Lagos",
    storeDescription: "Contemporary footwear, leather bags, eyewear, and luxury accessories.",
  },
  {
    key: "aso",
    email: "aso@mystore.ng",
    name: "Zainab Musa",
    phoneNumber: "08023456789",
    storeName: "Aso & Thread",
    storeDescription: "Tailored menswear, womenswear, denim, and everyday essentials.",
  },
  {
    key: "kanohome",
    email: "home@mystore.ng",
    name: "Ibrahim Danjuma",
    phoneNumber: "08034567890",
    storeName: "Kano Home & Living",
    storeDescription: "Modern lighting, ceramics, coffee gear, cookware, and decor.",
  },
  {
    key: "aura",
    email: "aura@mystore.ng",
    name: "Chidinma Eze",
    phoneNumber: "08045678901",
    storeName: "Aura Glow Studio",
    storeDescription: "Botanical serums, niche fragrances, haircare, and clean skincare.",
  },
  {
    key: "apex",
    email: "apex@mystore.ng",
    name: "Emeka Nwosu",
    phoneNumber: "08056789012",
    storeName: "Apex Athletics",
    storeDescription: "Performance runners, strength equipment, recovery tools, and outdoor gear.",
  },
];

// [storeKey, category, name, price, imageIndex]
const RAW_CATALOG = [
  // ================= 1. ELECTRONICS — TECHHUB ABUJA (35 DISTINCT ITEMS) =================
  ["techhub", "electronics", "Sony WH-1000XM5 Wireless Noise-Canceling Headphones", 425000, 0],
  ["techhub", "electronics", "Apple Watch Series 9 GPS 45mm Aluminum", 580000, 1],
  ["techhub", "electronics", "Keychron K2 Pro Wireless Mechanical Keyboard", 145000, 2],
  ["techhub", "electronics", "Fujifilm X100V Classic Digital Compact Camera", 1650000, 3],
  ["techhub", "electronics", "MacBook Pro 14-inch M3 Pro Workstation", 2850000, 4],
  ["techhub", "electronics", "Marshall Emberton II Portable Bluetooth Speaker", 215000, 5],
  ["techhub", "electronics", "Logitech MX Master 3S Wireless Ergonomic Mouse", 138000, 6],
  ["techhub", "electronics", "Apple AirPods Pro 2nd Generation USB-C", 345000, 0],
  ["techhub", "electronics", "Samsung Galaxy Watch 6 Classic 47mm", 410000, 1],
  ["techhub", "electronics", "iPad Air 11-inch M2 Wi-Fi 256GB", 960000, 4],
  ["techhub", "electronics", "Bose QuietComfort Ultra Wireless Earbuds", 390000, 0],
  ["techhub", "electronics", "Sony Alpha a7 IV Full-Frame Mirrorless Camera", 3150000, 3],
  ["techhub", "electronics", "Dell UltraSharp 27-inch 4K USB-C Hub Monitor", 740000, 4],
  ["techhub", "electronics", "Anker 737 PowerCore 24K 140W Laptop Power Bank", 165000, 6],
  ["techhub", "electronics", "DJI Mini 4 Pro Fly More Combo Camera Drone", 1480000, 3],
  ["techhub", "electronics", "Sonos Roam 2 Waterproof Smart Portable Speaker", 245000, 5],
  ["techhub", "electronics", "Kindle Paperwhite Signature Edition 32GB", 265000, 4],
  ["techhub", "electronics", "Shure MV7X Podcast & Studio Dynamic Microphone", 295000, 5],
  ["techhub", "electronics", "Samsung T7 Shield 2TB Rugged Portable SSD", 220000, 6],
  ["techhub", "electronics", "Nintendo Switch OLED Model White Joy-Con", 485000, 2],
  ["techhub", "electronics", "PlayStation 5 Slim Digital Edition Console", 790000, 2],
  ["techhub", "electronics", "Garmin Forerunner 265 GPS Running Smartwatch", 620000, 1],
  ["techhub", "electronics", "Elgato Stream Deck MK.2 Studio Controller", 210000, 2],
  ["techhub", "electronics", "Logitech Brio 4K Ultra HD Pro Webcam", 235000, 3],
  ["techhub", "electronics", "Belkin BoostCharge Pro 3-in-1 MagSafe Stand", 185000, 1],
  ["techhub", "electronics", "JBL Charge 5 Wi-Fi Portable Party Speaker", 260000, 5],
  ["techhub", "electronics", "Rode Wireless GO II Dual Channel Mic System", 380000, 5],
  ["techhub", "electronics", "ASUS ROG Zephyrus G14 Gaming Laptop", 2450000, 4],
  ["techhub", "electronics", "Sennheiser Momentum 4 Wireless Headphones", 440000, 0],
  ["techhub", "electronics", "CalDigit TS4 Thunderbolt 4 Pro Dock", 510000, 6],
  ["techhub", "electronics", "GoPro HERO12 Black Action Camera Bundle", 545000, 3],
  ["techhub", "electronics", "Apple HomePod Mini Smart Speaker", 155000, 5],
  ["techhub", "electronics", "NuPhy Air75 V2 Low-Profile Mechanical Keyboard", 168000, 2],
  ["techhub", "electronics", "BenQ ScreenBar Halo LED Monitor Light", 195000, 4],
  ["techhub", "electronics", "Nothing Ear (a) Transparent Wireless Earbuds", 142000, 0],

  // ================= 2. FASHION & ACCESSORIES — ATELIER LAGOS (34 DISTINCT ITEMS) =================
  ["atelier", "fashion", "Nike Air Force 1 '07 Low Triple White Sneakers", 135000, 0],
  ["atelier", "fashion", "Minimalist Full-Grain Leather Crossbody Tote", 92000, 1],
  ["atelier", "fashion", "Polarized Tortoiseshell Acetate Wayfarer Sunglasses", 42000, 2],
  ["atelier", "fashion", "Handstitched Italian Suede Chelsea Ankle Boots", 115000, 3],
  ["atelier", "fashion", "Artisan Woven Leather Weekender Duffel Bag", 175000, 4],
  ["atelier", "fashion", "Italian Calfskin Dress Belt with Brushed Brass Buckle", 34000, 5],
  ["atelier", "fashion", "Adidas Samba OG Classic Gum-Sole Trainers", 128000, 0],
  ["atelier", "fashion", "Structured Saffiano Leather Executive Briefcase", 158000, 1],
  ["atelier", "fashion", "Titanium Aviator Blue-Light Blocking Eyeglasses", 48000, 2],
  ["atelier", "fashion", "Penny Loafer Hand-Burnished Calfskin Shoes", 110000, 3],
  ["atelier", "fashion", "Minimalist RFID-Blocking Bifold Leather Cardholder", 26000, 5],
  ["atelier", "fashion", "New Balance 550 Retro Court Leather Sneakers", 142000, 0],
  ["atelier", "fashion", "Quilted Lambskin Chain Shoulder Bag", 135000, 1],
  ["atelier", "fashion", "Retro Round Keyhole Bridge Acetate Sunglasses", 39000, 2],
  ["atelier", "fashion", "Suede Driving Moccasins with Pebble Rubber Sole", 88000, 3],
  ["atelier", "fashion", "Canvas & Bridle Leather Roll-Top Messenger Bag", 105000, 4],
  ["atelier", "fashion", "Woven Elastic Braided Casual Webbing Belt", 22000, 5],
  ["atelier", "fashion", "Converse Chuck 70 High-Top Heavy Canvas Sneakers", 85000, 0],
  ["atelier", "fashion", "Structured Mini Top-Handle Box Satchel", 96000, 1],
  ["atelier", "fashion", "Cat-Eye Glossy Black UV400 Designer Sunglasses", 44000, 2],
  ["atelier", "fashion", "Goodyear-Welted Leather Derby Dress Shoes", 125000, 3],
  ["atelier", "fashion", "Zip-Around Full-Grain Leather Passport Travel Wallet", 38000, 5],
  ["atelier", "fashion", "Onitsuka Tiger Mexico 66 Heritage Sneakers", 132000, 0],
  ["atelier", "fashion", "Soft Pebble Leather Slouchy Hobo Bag", 108000, 1],
  ["atelier", "fashion", "Rimless Gold-Tone Geometric Sun Frames", 52000, 2],
  ["atelier", "fashion", "Espadrille Woven Jute & Linen Summer Slip-Ons", 56000, 3],
  ["atelier", "fashion", "Hard-Shell Polycarbonate 20-Inch Cabin Carry-On", 165000, 4],
  ["atelier", "fashion", "Monogrammed Leather Valet Catchall Tray", 29000, 5],
  ["atelier", "fashion", "Vans Old Skool Suede & Canvas Skate Shoes", 78000, 0],
  ["atelier", "fashion", "Convertible Leather Backpack Purse", 112000, 1],
  ["atelier", "fashion", "Clubmaster Browline Polarized Sunshades", 46000, 2],
  ["atelier", "fashion", "Double Monk-Strap Cap-Toe Leather Oxfords", 138000, 3],
  ["atelier", "fashion", "Cashmere & Merino Wool Fringed Winter Scarf", 45000, 4],
  ["atelier", "fashion", "Braided Nappa Leather Magnetic Clasp Bracelet", 19500, 5],

  // ================= 3. APPAREL & WATCHES — ASO & THREAD (34 DISTINCT ITEMS) =================
  ["aso", "fashion", "Heavyweight 460gsm Organic Cotton Oversized Hoodie", 48000, 0],
  ["aso", "fashion", "European Flax Linen Tailor-Fit Button-Down Shirt", 36000, 1],
  ["aso", "fashion", "Chronograph Stainless Steel Dress Watch", 118000, 2],
  ["aso", "fashion", "14oz Japanese Selvedge Raw Denim Straight Jeans", 58000, 3],
  ["aso", "fashion", "Supima Cotton Essential Crewneck Tee 3-Pack", 32000, 4],
  ["aso", "fashion", "Pleated Relaxed-Fit Stretch Chino Trousers", 44000, 5],
  ["aso", "fashion", "Brushed Cotton Twill 6-Panel Dad Cap", 18500, 6],
  ["aso", "fashion", "Double-Faced Wool-Blend Tailored Overcoat", 148000, 0],
  ["aso", "fashion", "Oxford Cloth Button-Down Collar Dress Shirt", 34000, 1],
  ["aso", "fashion", "Automatic Skeleton Dial Mechanical Wristwatch", 165000, 2],
  ["aso", "fashion", "Relaxed Tapered Carpenter Utility Denim Pants", 54000, 3],
  ["aso", "fashion", "Merino Wool Fine-Knit Mock-Neck Sweater", 52000, 4],
  ["aso", "fashion", "Tailored Drawstring Linen-Blend Summer Trousers", 42000, 5],
  ["aso", "fashion", "Ribbed Fisherman Merino Wool Beanie Hat", 19000, 6],
  ["aso", "fashion", "Quilted Water-Repellent Lightweight Puffer Vest", 62000, 0],
  ["aso", "fashion", "Cuban Collar Viscose Resort Print Short-Sleeve Shirt", 31000, 1],
  ["aso", "fashion", "Minimalist Bauhaus Sapphire Quartz Watch", 95000, 2],
  ["aso", "fashion", "Vintage Stonewash Relaxed Trucker Denim Jacket", 68000, 3],
  ["aso", "fashion", "Pique Knit Mercerized Cotton Polo Shirt", 29500, 4],
  ["aso", "fashion", "Structured Double-Breasted Linen Suit Blazer", 125000, 5],
  ["aso", "fashion", "Reversible Cotton Twill Bucket Hat", 21000, 6],
  ["aso", "fashion", "French Terry Zip-Up Funnel-Neck Track Jacket", 55000, 0],
  ["aso", "fashion", "Crisp Poplin French-Cuff Formal Dress Shirt", 39000, 1],
  ["aso", "fashion", "200m Diver Rotating-Bezel Stainless Steel Watch", 145000, 2],
  ["aso", "fashion", "Slim-Straight Stretch Organic Cotton Jeans", 49000, 3],
  ["aso", "fashion", "Heavyweight Waffle-Knit Thermal Long-Sleeve Top", 33000, 4],
  ["aso", "fashion", "Tailored Pleated Bermudas Knee-Length Shorts", 35000, 5],
  ["aso", "fashion", "Woven Panama Straw Wide-Brim Sun Hat", 28000, 6],
  ["aso", "fashion", "Suede-Trimmed Corduroy Overshirt Shacket", 59000, 0],
  ["aso", "fashion", "Mandarin Collar Grandad Linen Tunic Shirt", 37000, 1],
  ["aso", "fashion", "Square Tank-Style Roman Numeral Dress Watch", 108000, 2],
  ["aso", "fashion", "Cargo Multi-Pocket Ripstop Tapered Trousers", 51000, 5],
  ["aso", "fashion", "Cashmere-Blend Crewneck Cardigan Sweater", 66000, 4],
  ["aso", "fashion", "Organic Combed Cotton Ribbed Crew Socks 5-Pack", 16000, 6],

  // ================= 4. HOME & LIVING — KANO HOME & LIVING (33 DISTINCT ITEMS) =================
  ["kanohome", "home", "Architect LED Desk Lamp with 15W Wireless Charger", 54000, 0],
  ["kanohome", "home", "Artisan Stoneware Pour-Over Coffee Carafe Set", 38500, 1],
  ["kanohome", "home", "Nordic Sculptural Ceramic Table Vase", 29000, 2],
  ["kanohome", "home", "Precision Gooseneck Electric Pour-Over Kettle", 78000, 3],
  ["kanohome", "home", "Belgian Stonewashed Linen Bedding Duvet Set", 125000, 4],
  ["kanohome", "home", "Hand-Poured Soy & Wood-Wick Aromatherapy Candle", 19500, 5],
  ["kanohome", "home", "Solid American Walnut Monitor Riser Desk Shelf", 68000, 6],
  ["kanohome", "home", "Pleated Mushroom Glass Ambient Table Lamp", 46000, 0],
  ["kanohome", "home", "Burr Manual Hand Coffee Grinder with Walnut Crank", 42000, 1],
  ["kanohome", "home", "Travertine Marble Decorative Pedestal Bowl", 52000, 2],
  ["kanohome", "home", "Enameled Cast-Iron Dutch Oven Casserole Pot 5.5L", 115000, 3],
  ["kanohome", "home", "600-Thread-Count Egyptian Cotton Sateen Sheet Set", 94000, 4],
  ["kanohome", "home", "Ultrasonic Ceramic Essential Oil Aroma Diffuser", 36000, 5],
  ["kanohome", "home", "Acacia Wood End-Grain Butcher Block Cutting Board", 34000, 6],
  ["kanohome", "home", "Rechargeable Cordless Brass Dining Table Lamp", 41000, 0],
  ["kanohome", "home", "Double-Walled Borosilicate Espresso Glasses Set of 4", 24000, 1],
  ["kanohome", "home", "Handwoven Seagrass Belly Storage Basket", 26500, 2],
  ["kanohome", "home", "Japanese Hammered Damascus Chef Knife 8-Inch", 85000, 3],
  ["kanohome", "home", "Chunky Hand-Knit Merino Wool Throw Blanket", 79000, 4],
  ["kanohome", "home", "Reed Diffuser Set in Smoked Amber Apothecary Glass", 22000, 5],
  ["kanohome", "home", "16-Piece Matte Glazed Stoneware Dinnerware Set", 88000, 6],
  ["kanohome", "home", "Minimalist Arc Floor Lamp with Linen Drum Shade", 92000, 0],
  ["kanohome", "home", "Stainless Steel French Press Insulated Coffee Maker", 44000, 1],
  ["kanohome", "home", "Minimalist Silent Sweep Oak Wall Clock 12-Inch", 31000, 2],
  ["kanohome", "home", "Tri-Ply Stainless Steel 10-Inch Frying Skillet", 58000, 3],
  ["kanohome", "home", "Waffle-Weave Organic Cotton Bath Towel 4-Piece Set", 48000, 4],
  ["kanohome", "home", "Brass Incense Burner & Sandalwood Cone Set", 18500, 5],
  ["kanohome", "home", "Airtight Borosilicate Glass Pantry Jar Canister Set", 39000, 6],
  ["kanohome", "home", "Warm Sunset Projection Ambient Mood Lamp", 27500, 0],
  ["kanohome", "home", "Matcha Bamboo Whisk Chasen & Ceramic Bowl Kit", 28000, 1],
  ["kanohome", "home", "Boucle Textured Lumbar Throw Pillow Cover Pair", 25000, 4],
  ["kanohome", "home", "Non-Stick Ceramic Coated Tamagoyaki Omelette Pan", 32000, 3],
  ["kanohome", "home", "Floating Solid Oak Wall Picture Ledge Shelf", 29500, 6],

  // ================= 5. BEAUTY & FRAGRANCE — AURA GLOW STUDIO (32 DISTINCT ITEMS) =================
  ["aura", "beauty", "Botanical 15% Vitamin C + Ferulic Brightening Serum", 24500, 0],
  ["aura", "beauty", "Oud & Bergamot Eau de Parfum Reserve 100ml", 85000, 1],
  ["aura", "beauty", "Ceramide + Niacinamide Barrier Repair Moisturizer", 22000, 2],
  ["aura", "beauty", "Cold-Pressed Moroccan Argan & Rosehip Facial Oil", 27500, 3],
  ["aura", "beauty", "Gentle Amino Acid & Green Tea Daily Gel Cleanser", 16500, 4],
  ["aura", "beauty", "Invisible Broad-Spectrum SPF 50+ PA++++ Sunscreen", 21000, 5],
  ["aura", "beauty", "Whipped Raw Shea & Vanilla Bean Body Butter", 18000, 6],
  ["aura", "beauty", "Multi-Molecular Hyaluronic Acid Hydrating Booster", 19500, 0],
  ["aura", "beauty", "Santal & Cardamom Unisex Eau de Parfum 100ml", 92000, 1],
  ["aura", "beauty", "Encapsulated 0.5% Retinol + Peptide Night Cream", 29000, 2],
  ["aura", "beauty", "Squalane + Sea Buckthorn Overnight Recovery Elixir", 31000, 3],
  ["aura", "beauty", "2% BHA Salicylic Acid Pore-Refining Liquid Exfoliant", 20500, 4],
  ["aura", "beauty", "Dewy Mineral Tinted Lip & Cheek Balm Duo", 15500, 5],
  ["aura", "beauty", "Coffee Arabica & Brown Sugar Exfoliating Body Scrub", 17500, 6],
  ["aura", "beauty", "10% Azelaic Acid + Centella Calming Suspension", 23000, 0],
  ["aura", "beauty", "Neroli Blossom & White Tea Cologne Intense 100ml", 78000, 1],
  ["aura", "beauty", "Caffeine + Peptide Depuffing Eye Contour Gel", 18500, 2],
  ["aura", "beauty", "Rosemary & Peppermint Scalp Strengthening Hair Oil", 19000, 3],
  ["aura", "beauty", "Chamomile & Oat Milk Micellar Cleansing Balm", 21500, 4],
  ["aura", "beauty", "Rosewater & Glycerin Hydrating Facial Mist Toner", 14500, 5],
  ["aura", "beauty", "Eucalyptus & Dead Sea Mineral Detox Bath Salts", 16000, 6],
  ["aura", "beauty", "Alpha Arbutin 2% + Kojic Dark Spot Corrector", 25000, 0],
  ["aura", "beauty", "Smoked Vetiver & Black Pepper Parfum Extrait 50ml", 96000, 1],
  ["aura", "beauty", "Collagen & Bakuchiol Firming Neck & Face Cream", 32000, 2],
  ["aura", "beauty", "Pure Jojoba & Marula Cuticle & Nail Nourish Oil", 12500, 3],
  ["aura", "beauty", "Kaolin Clay & Matcha Purifying Detox Face Mask", 19500, 4],
  ["aura", "beauty", "Peptide Plumping Glossy Lip Treatment", 14000, 5],
  ["aura", "beauty", "Sweet Almond & Geranium Silky Dry Body Oil", 22500, 6],
  ["aura", "beauty", "Snail Mucin 96% + Panthenol Repair Essence", 23500, 0],
  ["aura", "beauty", "Amber Vanilla & Tonka Bean Hair & Body Mist", 28000, 1],
  ["aura", "beauty", "Hydrocolloid Invisible Blemish Patch 72-Count", 9500, 2],
  ["aura", "beauty", "Silk Mulberry Pillowcase & Scrunchie Beauty Set", 34000, 5],

  // ================= 6. SPORTS & OUTDOOR — APEX ATHLETICS (32 DISTINCT ITEMS) =================
  ["apex", "sports", "Carbon-Plate Marathon Tempo Running Shoes", 168000, 0],
  ["apex", "sports", "Weatherproof 28L Commuter & Gym Backpack", 64000, 1],
  ["apex", "sports", "Competition Cast-Iron Powder-Coated Kettlebell 16kg", 52000, 2],
  ["apex", "sports", "Natural Rubber Laser-Alignment Yoga Mat 5mm", 34000, 3],
  ["apex", "sports", "Vacuum-Insulated Stainless Steel Sports Flask 1L", 22500, 4],
  ["apex", "sports", "Seamless Aero-Knit Performance Training Tee", 26000, 5],
  ["apex", "sports", "10mm Vegetable-Tanned Leather Powerlifting Belt", 46000, 6],
  ["apex", "sports", "Max-Cushion Daily Road Running Trainers", 132000, 0],
  ["apex", "sports", "Convertible 45L Gym Duffel with Ventilated Shoe Bay", 58000, 1],
  ["apex", "sports", "Hex Rubber-Encased Dumbbell Pair 2x10kg", 62000, 2],
  ["apex", "sports", "High-Density Cork Yoga Blocks Pair & Cotton Strap", 19500, 3],
  ["apex", "sports", "Leakproof Tritan Shaker Bottle with Wire Whisk 750ml", 12000, 4],
  ["apex", "sports", "2-in-1 Compression Liner Running Shorts 5-Inch", 28000, 5],
  ["apex", "sports", "Percussion Deep-Tissue Massage Gun 6-Head Kit", 74000, 6],
  ["apex", "sports", "Trail-Grip Gore-Tex All-Terrain Hiking Shoes", 154000, 0],
  ["apex", "sports", "Ultralight Reflective Hydration Running Vest", 44000, 1],
  ["apex", "sports", "Weighted Steel-Cable Speed Jump Rope", 15500, 2],
  ["apex", "sports", "Textured High-Density EPP Trigger-Point Foam Roller", 21000, 3],
  ["apex", "sports", "Electrolyte & Hydration Insulated Cycling Squeeze Bottle", 14500, 4],
  ["apex", "sports", "Quarter-Zip Thermal Fleece Outdoor Training Top", 39000, 5],
  ["apex", "sports", "Heavy-Duty Cotton Figure-8 Deadlift Lifting Straps", 14000, 6],
  ["apex", "sports", "Zero-Drop Wide-Toe-Box Cross-Training Shoes", 118000, 0],
  ["apex", "sports", "Waterproof Dry-Bag Roll-Top Kayak & Swim Pack 20L", 29000, 1],
  ["apex", "sports", "Fabric Non-Slip Glute Resistance Loop Bands Set of 3", 18000, 3],
  ["apex", "sports", "Dual-Wheel Ab Carver Pro Core Roller with Knee Pad", 25000, 2],
  ["apex", "sports", "Quick-Dry Microfiber Compact Gym & Travel Towel", 13500, 4],
  ["apex", "sports", "Compression Calf Recovery Sleeves Pair", 17500, 5],
  ["apex", "sports", "7mm Neoprene Competition Knee Sleeves Pair", 32000, 6],
  ["apex", "sports", "Polarized Wrap-Around Cycling & Running Sport Glasses", 36000, 0],
  ["apex", "sports", "Adjustable Doorway Pull-Up & Chin-Up Bar", 35000, 2],
  ["apex", "sports", "Acupressure Spike Recovery Mat & Pillow Set", 29500, 3],
  ["apex", "sports", "Padded Wrist-Wrap Breathable Weightlifting Gloves", 16500, 6],
];

const IMAGE_POOLS = {
  techhub: [
    "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=80",
  ],
  atelier: [
    "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
  ],
  aso: [
    "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80",
  ],
  kanohome: [
    "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1602607203588-d645c1c3e266?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=900&q=80",
  ],
  aura: [
    "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=80",
  ],
  apex: [
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80",
  ],
};

async function getOrCreateVendor({ email, name, phoneNumber, storeName, storeDescription }) {
  let vendor = await User.findOne({ email });
  if (!vendor) {
    const hashedPassword = await bcrypt.hash("Seller123!", 10);
    vendor = await User.create({
      name,
      email,
      phoneNumber,
      password: hashedPassword,
      role: "seller",
      sellerProfile: {
        storeName,
        storeDescription,
        isVerified: true,
      },
    });
    console.log(`Created seller: ${storeName} (${email} / Seller123!)`);
  }
  return vendor;
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URL || process.env.DATABASE_URL);
    console.log("Connected to MongoDB...");

    // Uncomment the next line if you want to clear previous seeded products first:
    // await Product.deleteMany({});

    const vendorMap = {};
    for (const v of VENDORS) {
      vendorMap[v.key] = await getOrCreateVendor(v);
    }

    const allowedCategories =
      Product.schema.path("category")?.enumValues || [];

    const offersPool = [0, 0, 0, 5, 8, 10, 12, 15, 20];

    const docs = RAW_CATALOG.map(([storeKey, category, name, price, imgIdx], index) => {
      let validCategory = category;
      if (allowedCategories.length > 0 && !allowedCategories.includes(validCategory)) {
        validCategory = allowedCategories.includes("fashion")
          ? "fashion"
          : allowedCategories[0];
      }

      const pool = IMAGE_POOLS[storeKey];
      const primaryImg = pool[imgIdx % pool.length];
      const secondaryImg = pool[(imgIdx + 1) % pool.length];

      const vendorObj = VENDORS.find((v) => v.key === storeKey);
      const quantity = ((index * 11) % 42) + 3; // 3 to 44 in stock
      const offer = offersPool[index % offersPool.length];

      return {
        name,
        price,
        quantity,
        offer,
        category: validCategory,
        description: `${name} — curated by ${vendorObj.storeName}. Built with premium materials, inspected for everyday reliability, and backed by fast nationwide delivery.`,
        images: [{ img: primaryImg }, { img: secondaryImg }],
        seller: vendorMap[storeKey]._id,
      };
    });

    const inserted = await Product.insertMany(docs);
    console.log(
      `Successfully seeded ${inserted.length} unique products across ${VENDORS.length} vendor storefronts!`
    );
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
}

seed();