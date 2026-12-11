/**
 * Seed script: pre-populate FoodItem collection with 8 sample items.
 *
 * Usage:
 *   cd server
 *   npm run seed-food
 *
 * Safe to run multiple times — skips items that already exist by name.
 */

import "dotenv/config";
import connectDB from "../configs/db.js";
import FoodItem from "../models/FoodItem.js";

const seedItems = [
    {
        name: "Large Popcorn",
        description: "Salted butter popcorn in a large bucket — the classic cinema snack.",
        category: "Popcorn",
        price: 250,
        image: "https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=400",
        available: true,
        stock: 100,
    },
    {
        name: "Caramel Popcorn",
        description: "Sweet caramel-coated popcorn, perfectly crunchy.",
        category: "Popcorn",
        price: 280,
        image: "https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400",
        available: true,
        stock: 80,
    },
    {
        name: "Coke",
        description: "Ice-cold Coca-Cola, 500ml.",
        category: "Drinks",
        price: 100,
        image: "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400",
        available: true,
        stock: 150,
    },
    {
        name: "Pepsi",
        description: "Chilled Pepsi, 500ml.",
        category: "Drinks",
        price: 100,
        image: "https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=400",
        available: true,
        stock: 150,
    },
    {
        name: "Nachos",
        description: "Crispy corn tortilla chips served with salsa dip.",
        category: "Snacks",
        price: 180,
        image: "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400",
        available: true,
        stock: 60,
    },
    {
        name: "French Fries",
        description: "Golden crispy fries, lightly salted.",
        category: "Snacks",
        price: 150,
        image: "https://images.unsplash.com/photo-1630431341973-02e1b662ec35?w=400",
        available: true,
        stock: 80,
    },
    {
        name: "Burger Combo",
        description: "Crispy chicken burger with fries and a medium Coke.",
        category: "Combos",
        price: 450,
        image: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400",
        available: true,
        stock: 40,
    },
    {
        name: "Coffee",
        description: "Hot cappuccino — the perfect companion for a long movie.",
        category: "Drinks",
        price: 120,
        image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400",
        available: true,
        stock: 100,
    },
];

const seed = async () => {
    try {
        await connectDB();
        console.log("Connected to database.");

        let created = 0;
        let skipped = 0;

        for (const item of seedItems) {
            const exists = await FoodItem.findOne({ name: item.name });
            if (exists) {
                console.log(`  ⏭  Skipped (already exists): ${item.name}`);
                skipped++;
            } else {
                await FoodItem.create(item);
                console.log(`  ✅ Created: ${item.name} (${item.category}) — ₹${item.price}`);
                created++;
            }
        }

        console.log(`\nSeed complete: ${created} created, ${skipped} skipped.`);
        process.exit(0);
    } catch (error) {
        console.error("Seed failed:", error);
        process.exit(1);
    }
};

seed();

