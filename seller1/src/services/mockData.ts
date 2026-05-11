import { faker } from '@faker-js/faker';

// Helper to generate consistent data
const generateProducts = (count) => {
  return Array.from({ length: count }).map((_, i) => ({
    id: `PROD-${1000 + i}`,
    name: faker.commerce.productName(),
    category: faker.commerce.department(),
    price: parseFloat(faker.commerce.price({ min: 10, max: 500 })),
    stock: faker.number.int({ min: 0, max: 100 }),
    status: faker.helpers.arrayElement(['active', 'draft', 'low_stock', 'out_of_stock']),
    image: `https://picsum.photos/seed/${i}/200`,
    sku: faker.string.alphanumeric(8).toUpperCase(),
    sales: faker.number.int({ min: 0, max: 500 }),
    rating: faker.number.float({ min: 3, max: 5, fractionDigits: 1 })
  }));
};

const generateOrders = (count) => {
  return Array.from({ length: count }).map((_, i) => ({
    id: `ORD-${5000 + i}`,
    customer: faker.person.fullName(),
    email: faker.internet.email(),
    date: faker.date.recent({ days: 30 }).toISOString(),
    amount: parseFloat(faker.commerce.price({ min: 50, max: 1000 })),
    status: faker.helpers.arrayElement(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
    payment_status: faker.helpers.arrayElement(['paid', 'unpaid', 'refunded']),
    items: faker.number.int({ min: 1, max: 5 })
  }));
};

const generateCustomers = (count) => {
  return Array.from({ length: count }).map((_, i) => ({
    id: `CUST-${2000 + i}`,
    name: faker.person.fullName(),
    email: faker.internet.email(),
    phone: faker.phone.number(),
    total_spent: parseFloat(faker.commerce.price({ min: 100, max: 5000 })),
    orders_count: faker.number.int({ min: 1, max: 50 }),
    type: faker.helpers.arrayElement(['new', 'repeat', 'vip']),
    join_date: faker.date.past().toISOString()
  }));
};

// Static data store
export const mockData = {
  products: generateProducts(20),
  orders: generateOrders(15),
  customers: generateCustomers(10),
  services: Array.from({ length: 8 }).map((_, i) => ({
    id: `SERV-${3000 + i}`,
    name: faker.company.buzzPhrase(),
    category: 'Professional Services',
    price: parseFloat(faker.commerce.price({ min: 50, max: 200 })),
    type: faker.helpers.arrayElement(['hourly', 'fixed']),
    status: 'active',
    bookings: faker.number.int({ min: 0, max: 20 })
  })),
  bookings: Array.from({ length: 12 }).map((_, i) => ({
    id: `BK-${8000 + i}`,
    customer: faker.person.fullName(),
    service: faker.company.buzzPhrase(),
    date: faker.date.future().toISOString(),
    status: faker.helpers.arrayElement(['upcoming', 'completed', 'cancelled']),
    amount: parseFloat(faker.commerce.price({ min: 50, max: 200 }))
  })),
  reviews: Array.from({ length: 8 }).map((_, i) => ({
    id: `REV-${9000 + i}`,
    customer: faker.person.fullName(),
    product: faker.commerce.productName(),
    rating: faker.number.int({ min: 1, max: 5 }),
    text: faker.lorem.sentence(),
    date: faker.date.recent().toISOString(),
    status: faker.helpers.arrayElement(['published', 'pending'])
  })),
  payments: Array.from({ length: 20 }).map((_, i) => ({
    id: `TRX-${7000 + i}`,
    amount: parseFloat(faker.commerce.price({ min: 50, max: 1000 })),
    status: faker.helpers.arrayElement(['completed', 'pending', 'failed']),
    method: faker.helpers.arrayElement(['Credit Card', 'PayPal', 'Bank Transfer']),
    date: faker.date.recent().toISOString()
  }))
};