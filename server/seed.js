const bcrypt = require('bcryptjs');
const { queryAll, queryOne, runSql } = require('./db');

// ========== CANTEEN MENU DATA ==========
const CANTEEN_ITEMS = {
    canteen_main: [
        { name: "Tea", category: "beverages", price: 15, description: "Classic hot tea brewed fresh with aromatic tea leaves." },
        { name: "Milk Tea", category: "beverages", price: 20, description: "Rich and creamy tea made with full cream milk and aromatic spices." },
        { name: "Coffee", category: "beverages", price: 25, description: "Freshly brewed hot coffee made with premium coffee powder and milk." },
        { name: "Hot Milk Glass", category: "beverages", price: 35, description: "A full glass of steaming hot milk, perfect for a healthy refreshment." },
        { name: "Lassi Glass", category: "beverages", price: 30, description: "Thick and creamy yogurt-based drink, sweetened and served chilled." },
        { name: "Lemon Shikanji", category: "beverages", price: 25, description: "Refreshing lemonade with a hint of salt, cumin, and black pepper." },
        { name: "Cold Coffee", category: "beverages", price: 70, description: "Chilled blended coffee made with milk, sugar, and ice." },
        { name: "Mango Shake", category: "beverages", price: 40, description: "Thick mango milkshake blended with ripe mangoes and chilled milk." },
        { name: "Banana Shake", category: "beverages", price: 40, description: "Creamy banana milkshake blended with fresh bananas and cold milk." },
        { name: "Butter Scotch Shake", category: "beverages", price: 80, description: "Premium butter scotch flavored milkshake, rich and indulgent." },
        { name: "Aloo Paratha", category: "paratha", price: 30, description: "Flaky whole-wheat flatbread stuffed with spiced mashed potatoes." },
        { name: "Aloo Pyaj Paratha", category: "paratha", price: 40, description: "Stuffed paratha filled with a spiced mix of potatoes and onions." },
        { name: "Paneer Paratha", category: "paratha", price: 60, description: "Flatbread stuffed with seasoned crumbled paneer and spices." },
        { name: "Mix Paratha", category: "paratha", price: 40, description: "Stuffed paratha with a mix of vegetables and spices." },
        { name: "Gobhi Paratha", category: "paratha", price: 40, description: "Whole-wheat flatbread filled with spiced grated cauliflower." },
        { name: "Onion Paratha", category: "paratha", price: 40, description: "Crispy paratha stuffed with spiced onion filling." },
        { name: "Momos (Plate)", category: "snacks", price: 60, description: "Steamed dumplings filled with seasoned vegetables, served with chutney." },
        { name: "Crunchy Momos (Plate)", category: "snacks", price: 70, description: "Deep-fried crispy momos served with tangy schezwan sauce." },
        { name: "Peri Peri French Fries", category: "snacks", price: 70, description: "Golden crispy french fries tossed in fiery peri peri seasoning." },
        { name: "Pav Bhaji", category: "snacks", price: 50, description: "Spiced mashed vegetable curry served with buttered pav buns." },
        { name: "Manchurian (Plate)", category: "snacks", price: 60, description: "Crispy vegetable balls tossed in a tangy Indo-Chinese sauce." },
        { name: "Noodle Burger", category: "snacks", price: 40, description: "Unique fusion burger with crispy noodle patty, veggies, and sauces." },
        { name: "Cheese Burger", category: "snacks", price: 50, description: "Classic burger with a veggie patty, melted cheese, and special sauce." },
        { name: "Hot Dog", category: "snacks", price: 20, description: "Soft bun filled with a spiced sausage, onions, and mustard-ketchup." },
        { name: "Samosa", category: "snacks", price: 15, description: "Crispy golden pastry stuffed with spiced potato and pea filling." },
        { name: "Bun Samosa", category: "snacks", price: 35, description: "Samosa sandwiched inside a soft bun with chutneys." },
        { name: "Chana Samosa (Full Plate)", category: "snacks", price: 50, description: "Crushed samosa topped with spiced chickpea curry and chutneys." },
        { name: "Chana Samosa (Half Plate)", category: "snacks", price: 30, description: "Half portion of chana samosa with chickpea curry and chutneys." },
        { name: "Bread Pakora", category: "snacks", price: 20, description: "Bread slices stuffed with potato, dipped in gram flour batter and fried." },
        { name: "Bread Roll", category: "snacks", price: 20, description: "Crispy deep-fried roll stuffed with spiced mashed potato filling." },
        { name: "Pattie", category: "snacks", price: 20, description: "Crispy deep-fried patty filled with a spiced vegetable stuffing." },
        { name: "Special Pattie", category: "snacks", price: 30, description: "Premium pattie with extra stuffing and special masala blend." },
        { name: "Paneer Pattie", category: "snacks", price: 30, description: "Crispy pattie stuffed with seasoned paneer and spices." },
        { name: "Chaat Papri", category: "snacks", price: 60, description: "Crispy papri topped with yogurt, chutneys, chickpeas, and spices." },
        { name: "Dahi Vada", category: "snacks", price: 50, description: "Soft lentil dumplings soaked in creamy yogurt with chutneys." },
        { name: "Tikki (2 Pcs)", category: "snacks", price: 50, description: "Crispy golden potato tikkis served with chutneys and chickpeas." },
        { name: "Tikki Chana (2 Pcs)", category: "snacks", price: 60, description: "Aloo tikki topped with spiced chana, yogurt, and chutneys." },
        { name: "White Pasta", category: "snacks", price: 80, description: "Creamy white sauce pasta with mixed vegetables and Italian herbs." },
        { name: "Red Pasta", category: "snacks", price: 100, description: "Tangy tomato-based red sauce pasta with veggies and spices." },
        { name: "Veg Wrap", category: "snacks", price: 50, description: "Soft tortilla wrap filled with fresh veggies and sauces." },
        { name: "Paneer Wrap", category: "snacks", price: 60, description: "Tortilla wrap loaded with spiced paneer, veggies, and cream." },
        { name: "Plain Maggi", category: "maggi", price: 30, description: "Classic Maggi noodles cooked with the original masala." },
        { name: "Veg Maggi", category: "maggi", price: 40, description: "Maggi noodles loaded with fresh mixed vegetables." },
        { name: "Butter Maggi", category: "maggi", price: 40, description: "Maggi noodles tossed in generous amounts of butter." },
        { name: "Sweet Corn Maggi", category: "maggi", price: 50, description: "Maggi noodles mixed with sweet corn kernels." },
        { name: "Special Veg Maggi With Butter", category: "maggi", price: 50, description: "Loaded Maggi with mixed veggies, extra butter, and spices." },
        { name: "Schezwan Maggi", category: "maggi", price: 50, description: "Spicy Maggi noodles tossed in fiery schezwan sauce." },
        { name: "Noodles (Full Plate)", category: "maggi", price: 60, description: "Full plate of stir-fried hakka noodles with vegetables." },
        { name: "Noodles (Half Plate)", category: "maggi", price: 40, description: "Half portion of stir-fried hakka noodles." },
        { name: "Veg Sandwich", category: "sandwich", price: 30, description: "Fresh vegetable sandwich with cucumber, tomato, and chutney." },
        { name: "Grill Sandwich", category: "sandwich", price: 70, description: "Grilled sandwich with melted cheese and veggies." },
        { name: "Cheese Sandwich", category: "sandwich", price: 90, description: "Loaded cheese sandwich grilled to perfection." },
        { name: "Corn Sandwich", category: "sandwich", price: 90, description: "Grilled sandwich stuffed with sweet corn and cheese." },
        { name: "Spring Roll", category: "sandwich", price: 60, description: "Crispy deep-fried rolls filled with mixed vegetables." },
        { name: "Crunchy Spring Roll", category: "sandwich", price: 70, description: "Extra crispy spring rolls with a crunchy coating." },
        { name: "Sambhar Bada (2 Pcs)", category: "meals", price: 60, description: "Soft lentil vadas soaked in flavorful sambhar." },
        { name: "Masala Dosa", category: "meals", price: 60, description: "Crispy golden dosa filled with spiced potato masala." },
        { name: "Paneer Dosa", category: "meals", price: 80, description: "Crispy dosa with a generous paneer filling." },
        { name: "Uttapam Dosa", category: "meals", price: 70, description: "Thick, soft pancake topped with onions, tomatoes, and chilies." },
        { name: "Chhole Bhature (Plate)", category: "meals", price: 60, description: "Spicy chickpea curry with fluffy deep-fried bhature." },
        { name: "Chhoe Kulcha (Plate)", category: "meals", price: 50, description: "Spiced chickpea curry served with soft, buttered kulcha." },
        { name: "Fried Rice (Plate)", category: "meals", price: 80, description: "Indo-Chinese style fried rice with vegetables and soy sauce." },
        { name: "Chana Rice (Full Plate)", category: "meals", price: 70, description: "Steamed rice served with spiced chickpea curry." }
    ],
    canteen_north: [
        { name: "Espresso", category: "beverages", price: 40, description: "Strong single-shot espresso, bold and aromatic." },
        { name: "Cappuccino", category: "beverages", price: 60, description: "Frothy cappuccino with steamed milk and cocoa." },
        { name: "Cold Coffee", category: "beverages", price: 80, description: "Blended iced coffee with cream and chocolate drizzle." },
        { name: "Hot Chocolate", category: "beverages", price: 70, description: "Rich and creamy hot chocolate topped with marshmallows." },
        { name: "Green Tea", category: "beverages", price: 30, description: "Light and refreshing green tea with antioxidant benefits." },
        { name: "Iced Tea", category: "beverages", price: 50, description: "Chilled lemon iced tea, sweet and tangy." },
        { name: "Mango Smoothie", category: "beverages", price: 70, description: "Thick mango smoothie blended with yogurt and honey." },
        { name: "Veg Sandwich", category: "sandwich", price: 40, description: "Fresh veggie sandwich with lettuce, tomato, and herb spread." },
        { name: "Grill Sandwich", category: "sandwich", price: 80, description: "Grilled sandwich with cheese, corn, and capsicum." },
        { name: "Club Sandwich", category: "sandwich", price: 120, description: "Triple-layer club sandwich with cheese and sauces." },
        { name: "Panini", category: "sandwich", price: 100, description: "Italian-style pressed sandwich with mozzarella and pesto." },
        { name: "White Pasta", category: "snacks", price: 90, description: "Creamy white sauce penne pasta with mushrooms." },
        { name: "Red Pasta", category: "snacks", price: 100, description: "Tangy arrabbiata pasta with fresh basil and parmesan." },
        { name: "Garlic Bread", category: "snacks", price: 60, description: "Crispy baguette slices with garlic butter and herbs." },
        { name: "French Fries", category: "snacks", price: 70, description: "Golden crispy fries with ketchup and mayo." },
        { name: "Nachos", category: "snacks", price: 90, description: "Tortilla chips with cheese sauce and salsa." },
        { name: "Veg Wrap", category: "snacks", price: 60, description: "Whole wheat wrap with grilled veggies and hummus." },
        { name: "Chocolate Brownie", category: "snacks", price: 60, description: "Rich fudgy chocolate brownie served warm." },
        { name: "Pastry", category: "snacks", price: 50, description: "Fresh cream pastry with seasonal fruit topping." },
        { name: "Cheesecake Slice", category: "snacks", price: 120, description: "New York style baked cheesecake with berry compote." }
    ],
    canteen_south: [
        { name: "Tea", category: "beverages", price: 15, description: "Hot chai for late-night study sessions." },
        { name: "Coffee", category: "beverages", price: 25, description: "Strong coffee for all-nighter evenings." },
        { name: "Hot Milk", category: "beverages", price: 30, description: "Warm milk to wind down before bed." },
        { name: "Plain Maggi", category: "maggi", price: 35, description: "Late-night comfort — classic Maggi noodles." },
        { name: "Butter Maggi", category: "maggi", price: 45, description: "Maggi loaded with butter for extra indulgence." },
        { name: "Egg Maggi", category: "maggi", price: 50, description: "Maggi topped with scrambled eggs and spices." },
        { name: "Schezwan Maggi", category: "maggi", price: 55, description: "Spicy schezwan Maggi, a hostel favorite." },
        { name: "Noodles (Full Plate)", category: "maggi", price: 65, description: "Hakka noodles stir-fried with veggies." },
        { name: "Noodles (Half Plate)", category: "maggi", price: 40, description: "Half portion of stir-fried noodles." },
        { name: "Egg Fried Rice", category: "meals", price: 70, description: "Fried rice with scrambled eggs and veggies." },
        { name: "Veg Fried Rice", category: "meals", price: 60, description: "Indo-Chinese fried rice with vegetables." },
        { name: "Egg Roll", category: "sandwich", price: 40, description: "Egg omelette wrapped in a paratha with chutney." },
        { name: "Paneer Roll", category: "sandwich", price: 60, description: "Spiced paneer tikka wrapped in a flaky paratha." },
        { name: "Chicken Roll", category: "sandwich", price: 70, description: "Tandoori chicken pieces wrapped in a soft paratha." },
        { name: "Samosa", category: "snacks", price: 15, description: "Crispy samosa, available round the clock." },
        { name: "Bread Omelette", category: "snacks", price: 30, description: "Fluffy omelette served between toasted bread." },
        { name: "Momos (Plate)", category: "snacks", price: 65, description: "Hot steamed momos — perfect midnight snack." },
        { name: "Cheese Burger", category: "snacks", price: 55, description: "Cheesy burger with extra toppings." },
        { name: "Spring Roll", category: "sandwich", price: 50, description: "Fried spring rolls with sweet chili sauce." },
        { name: "Aloo Paratha", category: "paratha", price: 35, description: "Stuffed aloo paratha, a filling late-night option." }
    ],
    canteen_lib: [
        { name: "Tea", category: "beverages", price: 15, description: "Quick cup of chai between classes." },
        { name: "Cold Coffee", category: "beverages", price: 50, description: "Chilled coffee to beat the heat." },
        { name: "Lassi", category: "beverages", price: 25, description: "Sweet lassi — thick and refreshing." },
        { name: "Lemon Soda", category: "beverages", price: 20, description: "Fizzy lemon soda with a pinch of salt." },
        { name: "Samosa", category: "snacks", price: 15, description: "Crispy samosa, the all-time favorite campus snack." },
        { name: "Bun Samosa", category: "snacks", price: 30, description: "Samosa in a bun with chutney." },
        { name: "Bread Pakora", category: "snacks", price: 20, description: "Deep-fried bread pakora, crispy and filling." },
        { name: "Pattie", category: "snacks", price: 15, description: "Quick veggie pattie for a snack break." },
        { name: "Momos (Plate)", category: "snacks", price: 55, description: "Steamed veg momos — quick and tasty." },
        { name: "Crunchy Momos (Plate)", category: "snacks", price: 65, description: "Fried momos with schezwan dip." },
        { name: "Peri Peri French Fries", category: "snacks", price: 65, description: "Spiced fries for a quick munch." },
        { name: "Chaat Papri", category: "snacks", price: 50, description: "Tangy chaat papri — a campus favorite." },
        { name: "Dahi Vada", category: "snacks", price: 45, description: "Soft vada in chilled yogurt and chutney." },
        { name: "Tikki (2 Pcs)", category: "snacks", price: 45, description: "Golden aloo tikki with chutneys." },
        { name: "Pav Bhaji", category: "snacks", price: 55, description: "Buttery pav bhaji — filling and delicious." },
        { name: "Manchurian (Plate)", category: "snacks", price: 65, description: "Crispy veg manchurian in tangy gravy." },
        { name: "Plain Maggi", category: "maggi", price: 30, description: "Quick Maggi fix between lectures." },
        { name: "Veg Maggi", category: "maggi", price: 40, description: "Maggi with extra veggies." },
        { name: "Veg Sandwich", category: "sandwich", price: 35, description: "Simple veg sandwich, quick and fresh." },
        { name: "Grill Sandwich", category: "sandwich", price: 65, description: "Grilled cheese sandwich, hot and crispy." }
    ]
};

function seed() {
    console.log('🌱 Seeding database...');

    const itemCount = queryOne('SELECT COUNT(*) as count FROM menu_items');
    if (itemCount && itemCount.count > 0) {
        console.log('  Database already seeded. Skipping.');
        return;
    }

    // Seed admin user
    const adminHash = bcrypt.hashSync('admin123', 10);
    runSql(
        'INSERT OR IGNORE INTO users (name, email, password_hash, roll_no, is_admin) VALUES (?, ?, ?, ?, 1)',
        ['Admin', 'admin@nitj.ac.in', adminHash, 'ADMIN']
    );
    console.log('  ✅ Admin user created (admin@nitj.ac.in / admin123)');

    // Seed demo users
    const demoUsers = [
        { name: 'Rahul Sharma', email: 'rahul@nitj.ac.in', password: 'rahul123', rollNo: '2024CS101' },
        { name: 'Priya Mehta', email: 'priya@nitj.ac.in', password: 'priya123', rollNo: '2024EC202' },
        { name: 'Amit Kumar', email: 'amit@nitj.ac.in', password: 'amit123', rollNo: '2024ME303' }
    ];
    for (const u of demoUsers) {
        try {
            runSql(
                'INSERT INTO users (name, email, password_hash, roll_no, is_admin) VALUES (?, ?, ?, ?, 0)',
                [u.name, u.email, bcrypt.hashSync(u.password, 10), u.rollNo]
            );
        } catch (e) { /* already exists */ }
    }
    console.log('  ✅ Demo users created');

    // Seed menu items
    for (const [canteenId, items] of Object.entries(CANTEEN_ITEMS)) {
        for (const item of items) {
            runSql(
                'INSERT INTO menu_items (canteen_id, name, category, price, description) VALUES (?, ?, ?, ?, ?)',
                [canteenId, item.name, item.category, item.price, item.description]
            );
        }
        console.log(`  ✅ ${items.length} items seeded for ${canteenId}`);
    }

    // Seed sample reviews
    const users = queryAll('SELECT id, name FROM users WHERE is_admin = 0');
    const allItems = queryAll('SELECT id, canteen_id, name FROM menu_items');

    const sampleReviews = [
        { itemName: 'Aloo Paratha', canteen: 'canteen_main', comment: 'Best aloo paratha on campus! Perfectly stuffed.', rating: 5 },
        { itemName: 'Samosa', canteen: 'canteen_main', comment: 'Crispy samosa every time! So flavorful.', rating: 5 },
        { itemName: 'Cold Coffee', canteen: 'canteen_main', comment: 'Cold coffee is unbeatable! Perfect blend.', rating: 4 },
        { itemName: 'Momos (Plate)', canteen: 'canteen_main', comment: 'Momos are perfectly steamed. The chutney is fire!', rating: 5 },
        { itemName: 'Cappuccino', canteen: 'canteen_north', comment: 'Best cappuccino on campus, cafe-quality!', rating: 5 },
        { itemName: 'Grill Sandwich', canteen: 'canteen_north', comment: 'Grill sandwich is loaded with cheese!', rating: 5 },
        { itemName: 'Plain Maggi', canteen: 'canteen_south', comment: 'Late night Maggi is the best comfort food.', rating: 4 },
        { itemName: 'Egg Maggi', canteen: 'canteen_south', comment: 'Egg Maggi at midnight — nothing beats it!', rating: 5 },
        { itemName: 'Samosa', canteen: 'canteen_lib', comment: 'Quick samosa between classes — always crispy!', rating: 4 },
        { itemName: 'Chaat Papri', canteen: 'canteen_lib', comment: 'Chaat papri is the best snack on campus.', rating: 5 },
    ];

    for (const review of sampleReviews) {
        const item = allItems.find(i => i.name === review.itemName && i.canteen_id === review.canteen);
        if (item && users.length > 0) {
            const user = users[Math.floor(Math.random() * users.length)];
            const date = '2026-02-' + String(14 + Math.floor(Math.random() * 7)).padStart(2, '0');
            runSql(
                'INSERT INTO reviews (item_id, canteen_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [item.id, review.canteen, user.id, user.name, review.rating, review.comment, date]
            );
        }
    }
    console.log('  ✅ Sample reviews seeded');

    // Seed sample feedback
    if (users.length >= 2) {
        runSql(
            'INSERT INTO feedback (user_id, user_name, rating, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)',
            [users[0].id, users[0].name, 5, 'food_quality', 'The food quality has improved a lot this semester!', '2026-02-18']
        );
        runSql(
            'INSERT INTO feedback (user_id, user_name, rating, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)',
            [users[1].id, users[1].name, 4, 'service', 'Service is generally quick during non-peak hours.', '2026-02-17']
        );
    }
    console.log('  ✅ Sample feedback seeded');
    console.log('🎉 Database seeding complete!');
}

module.exports = seed;
