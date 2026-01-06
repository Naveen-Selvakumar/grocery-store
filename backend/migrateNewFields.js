import mongoose from 'mongoose';
import Product from './models/Product.js';
import dotenv from 'dotenv';

dotenv.config();

const migrateNewFields = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find all products without the new fields
    const products = await Product.find({
      $or: [
        { playCategory: { $exists: false } },
        { batteryType: { $exists: false } },
        { material: { $exists: false } }
      ]
    });
    
    console.log(`Found ${products.length} products to update`);

    // Simple mapping based on category
    const categoryMapping = {
      'Toys': { 
        playCategory: 'indoor', 
        batteryType: 'no-battery', 
        material: ['plastic'] 
      },
      'Food': { 
        playCategory: 'indoor', 
        batteryType: 'no-battery', 
        material: ['paper', 'plastic'] 
      },
      'Accessories': { 
        playCategory: 'both', 
        batteryType: 'no-battery', 
        material: ['fabric', 'plastic'] 
      },
      'Health': { 
        playCategory: 'indoor', 
        batteryType: 'removable', 
        material: ['electronic', 'plastic'] 
      },
      'Grooming': { 
        playCategory: 'indoor', 
        batteryType: 'removable', 
        material: ['plastic', 'rubber'] 
      }
    };

    for (const product of products) {
      const mapping = categoryMapping[product.category] || {
        playCategory: 'indoor',
        batteryType: 'no-battery',
        material: ['plastic']
      };

      const updateData = {};
      
      if (!product.playCategory) {
        updateData.playCategory = mapping.playCategory;
      }
      
      if (!product.batteryType) {
        updateData.batteryType = mapping.batteryType;
      }
      
      if (!product.material || product.material.length === 0) {
        updateData.material = mapping.material;
      }

      if (Object.keys(updateData).length > 0) {
        await Product.findByIdAndUpdate(product._id, updateData);
        console.log(`Updated product ${product.name} with:`, updateData);
      }
    }

    console.log('Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrateNewFields();
