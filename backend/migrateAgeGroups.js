import mongoose from 'mongoose';
import Product from './models/Product.js';
import dotenv from 'dotenv';

dotenv.config();

const migrateAgeGroups = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find all products without ageGroup
    const products = await Product.find({ ageGroup: { $exists: false } });
    console.log(`Found ${products.length} products to update`);

    // Simple age group assignment based on category
    const ageGroupMapping = {
      'Toys': '3-5 years',
      'Food': '0-2 years',
      'Accessories': '6-8 years',
      'Health': '9-12 years',
      'Grooming': '13+ years'
    };

    for (const product of products) {
      const ageGroup = ageGroupMapping[product.category] || '3-5 years';
      await Product.findByIdAndUpdate(product._id, { 
        ageGroup,
        popularity: Math.floor(Math.random() * 100) // Random popularity for demo
      });
      console.log(`Updated product ${product.name} with age group: ${ageGroup}`);
    }

    console.log('Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrateAgeGroups();
