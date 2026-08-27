# Car Wash Mobile

Mobile management app for a car wash business — track orders, customers, vehicles, staff, and services on the go.

Built with **Expo (React Native)** + a **Node.js / Prisma** backend.

---

## Features

- **Dashboard** — quick stats (total orders, users, pending, completed) and shortcuts
- **Orders** — list, search, filter by status, create new orders
- **Create Order** — pick customer → only their vehicles, staff, services, notes
- **History** — past orders with filters and search
- **Profile** — account / settings tab
- **Vehicles linked to customers** — vehicle dropdown only shows cars owned by the selected customer
- Dark UI with NativeWind (Tailwind for React Native)

---

## Tech Stack

| Layer        | Stack                                      |
|--------------|--------------------------------------------|
| Mobile       | Expo, React Native, Expo Router, TypeScript |
| Styling      | NativeWind (Tailwind CSS v3)               |
| Icons        | `@expo/vector-icons` (MaterialIcons)       |
| Backend      | Node.js, Express (or similar), Prisma      |
| Database     | PostgreSQL                                 |

---

## Project Structure

```text
car-wash-mobile/
├── mobile/                 # Expo React Native app
│   ├── app/
│   │   └── (tabs)/
│   │       ├── index.tsx       # Dashboard
│   │       ├── orders.tsx      # Orders list
│   │       ├── history.tsx     # History
│   │       ├── profile.tsx     # Profile
│   │       └── _layout.tsx     # Tab bar
│   ├── components/
│   ├── controllers/            # API client helpers
│   ├── assets/
│   └── ...
└── backend/                # API + Prisma
    ├── src/
    │   └── controllers/
    ├── prisma/
    └── ...
