import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/Product.js';

dotenv.config();

const toyProducts = [
  {
    name: "LEGO Classic Creative Bricks",
    description: "A versatile set of colorful LEGO bricks for endless creative building possibilities. Perfect for developing fine motor skills and imagination.",
    actualPrice: 29.99,
    discount: 10,
    price: 26.99,
    category: "Building Blocks",
    ageGroup: "6-8 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["plastic"],
    totalStock: 50,
    imageUrl: "uploads/1754972669006-1.jpg",
    inStock: true,
    popularity: 95,
    averageRating: 4.8,
    reviewCount: 124
  },
  {
    name: "Remote Control Racing Car",
    description: "High-speed remote control car with LED lights and realistic engine sounds. Great for outdoor racing adventures.",
    actualPrice: 79.99,
    discount: 15,
    price: 67.99,
    category: "Electronic Toys",
    ageGroup: "9-12 years",
    playCategory: "outdoor",
    batteryType: "removable",
    material: ["plastic", "metal"],
    totalStock: 25,
    imageUrl: "uploads/1754972747866-2.jpg",
    inStock: true,
    popularity: 88,
    averageRating: 4.6,
    reviewCount: 89
  },
  {
    name: "Educational Learning Tablet",
    description: "Interactive learning tablet with educational games, alphabet learning, and number recognition for preschoolers.",
    actualPrice: 59.99,
    discount: 20,
    price: 47.99,
    category: "Educational Toys",
    ageGroup: "3-5 years",
    playCategory: "indoor",
    batteryType: "non-removable",
    material: ["plastic", "electronic"],
    totalStock: 35,
    imageUrl: "uploads/1754972787532-3.jpg",
    inStock: true,
    popularity: 92,
    averageRating: 4.7,
    reviewCount: 156
  },
  {
    name: "Teddy Bear Plush Toy",
    description: "Soft and cuddly teddy bear made from premium materials. Perfect companion for bedtime and comfort.",
    actualPrice: 24.99,
    discount: 0,
    price: 24.99,
    category: "Dolls & Stuffed Animals",
    ageGroup: "0-2 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["fabric"],
    totalStock: 75,
    imageUrl: "uploads/1754972822622-4.jpg",
    inStock: true,
    popularity: 85,
    averageRating: 4.9,
    reviewCount: 203
  },
  {
    name: "Art & Craft Deluxe Set",
    description: "Complete art set with crayons, colored pencils, markers, paper, and stickers for creative expression.",
    actualPrice: 34.99,
    discount: 12,
    price: 30.79,
    category: "Arts & Crafts",
    ageGroup: "6-8 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["paper", "wood", "plastic"],
    totalStock: 40,
    imageUrl: "uploads/1754972884782-5.jpg",
    inStock: true,
    popularity: 78,
    averageRating: 4.5,
    reviewCount: 67
  },
  {
    name: "Soccer Ball - Official Size",
    description: "Professional quality soccer ball perfect for outdoor play and sports activities. Durable and weather-resistant.",
    actualPrice: 19.99,
    discount: 5,
    price: 18.99,
    category: "Sports & Outdoor",
    ageGroup: "9-12 years",
    playCategory: "outdoor",
    batteryType: "no-battery",
    material: ["rubber"],
    totalStock: 60,
    imageUrl: "uploads/1754973703736-9.jpg",
    inStock: true,
    popularity: 82,
    averageRating: 4.4,
    reviewCount: 95
  },
  {
    name: "Musical Piano Keyboard",
    description: "Beginner-friendly electronic piano with 61 keys, multiple sounds, and built-in learning modes.",
    actualPrice: 89.99,
    discount: 18,
    price: 73.79,
    category: "Musical Instruments",
    ageGroup: "6-8 years",
    playCategory: "indoor",
    batteryType: "removable",
    material: ["plastic", "electronic"],
    totalStock: 20,
    imageUrl: "uploads/1754973748686-10.jpg",
    inStock: true,
    popularity: 90,
    averageRating: 4.6,
    reviewCount: 78
  },
  {
    name: "Action Figure Hero Set",
    description: "Set of 4 superhero action figures with moveable joints and accessories. Perfect for imaginative play.",
    actualPrice: 39.99,
    discount: 25,
    price: 29.99,
    category: "Action Figures",
    ageGroup: "6-8 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["plastic"],
    totalStock: 45,
    imageUrl: "uploads/1754973972290-6.jpg",
    inStock: true,
    popularity: 87,
    averageRating: 4.7,
    reviewCount: 112
  },
  {
    name: "Board Game - Family Fun Night",
    description: "Classic family board game for 2-6 players. Promotes strategic thinking and family bonding time.",
    actualPrice: 29.99,
    discount: 8,
    price: 27.59,
    category: "Board Games",
    ageGroup: "9-12 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["paper", "plastic"],
    totalStock: 30,
    imageUrl: "uploads/1754974026294-8.jpg",
    inStock: true,
    popularity: 75,
    averageRating: 4.3,
    reviewCount: 58
  },
  {
    name: "Building Blocks Engineering Set",
    description: "Advanced building set with gears, wheels, and mechanical parts for building moving machines and vehicles.",
    actualPrice: 69.99,
    discount: 22,
    price: 54.59,
    category: "Building Blocks",
    ageGroup: "9-12 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["plastic", "metal"],
    totalStock: 25,
    imageUrl: "uploads/1754974101205-7.jpg",
    inStock: true,
    popularity: 93,
    averageRating: 4.8,
    reviewCount: 145
  },
  {
    name: "Collectible Robot Figure",
    description: "Limited edition transforming robot figure with intricate details. Perfect for collectors and enthusiasts.",
    actualPrice: 99.99,
    discount: 15,
    price: 84.99,
    category: "Action Figures",
    ageGroup: "13+ years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["plastic", "metal"],
    totalStock: 15,
    imageUrl: "uploads/1754975882412-11.jpg",
    inStock: true,
    popularity: 88,
    averageRating: 4.9,
    reviewCount: 67
  },
  {
    name: "Baby Rattle Set",
    description: "Colorful and safe rattle set designed for infants. Helps develop hand-eye coordination and sensory skills.",
    actualPrice: 14.99,
    discount: 0,
    price: 14.99,
    category: "Educational Toys",
    ageGroup: "0-2 years",
    playCategory: "indoor",
    batteryType: "no-battery",
    material: ["plastic", "fabric"],
    totalStock: 80,
    imageUrl: "uploads/1754975925900-12.jpg",
    inStock: true,
    popularity: 72,
    averageRating: 4.2,
    reviewCount: 134
  }
];

const seedProducts = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to database');

    // Clear existing products
    await Product.deleteMany({});
    console.log('Cleared existing products');

    // Insert new products
    await Product.insertMany(toyProducts);
    console.log(`Seeded ${toyProducts.length} toy products successfully!`);

    process.exit(0);
  } catch (error) {
    console.error('Error seeding products:', error);
    process.exit(1);
  }
};

seedProducts();
