# Mapindo Auto Repair

Responsive mobile-first & desktop web application for **Mapindo Auto Repair** — *Professional Finishing & Bodywork*.  
> *"Mapindo – Your Car, Our Priority"*

## Tech Stack
- **React 18 + Vite + TypeScript (strict)**
- **Tailwind CSS** (brand tokens in `src/index.css` & `tailwind.config.js`)
- **React Router v6** (role-based route guards for Customer & Admin)
- **Zustand** (auth, app state, multi-step booking draft)
- **lucide-react** (icons) & **Recharts** (admin revenue chart)
- **Vitest** (unit tests for Price Guide, compatibility map, transitions, and quote lock)

## Getting Started

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npm test
```

Build for production:

```bash
npm run build
```

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `raisha@mapindo.id` | `password123` |
| **Admin** | `admin@mapindo.id` | `admin123` |

## Editing the Price Guide
All reference prices, size/panel/body-class/paint-type multipliers, duration rules, panel-damage compatibility, add-ons, multi-panel discounts, modification guide items, and `QUOTE_EXPIRY_DAYS` (default: `3` days) live in one file:
- `src/config/priceGuide.ts`

## Workshop Info
- **Address**: Jl. Raya Bekasi Timur No.123, Bekasi
- **WhatsApp**: +62 812 3456 7890
- **Email**: cs@mapindo.id
- **Operating Hours**: Mon – Sat, 08:00 – 20:00
