
# BookMySeat – Next.js + Prisma (Owner / Organiser / Staff)

Features:
- Owner, Organiser, Staff roles (basic token auth)
- Auditoriums with variable rows and per-row seat counts
- SeatGroups (Gold, Diamond...) per event with price
- Bookings with total/paid/remaining and QR generation
- Scanner API toggles IN/OUT with logs
- WhatsApp share link on ticket page

## Quick start
```bash
npm install
cp .env.example .env
npx prisma generate
npm run dev
```
Open http://localhost:3000

### .env
```
DATABASE_URL="mongodb://localhost:27017/bookmyseat"
JWT_SECRET=supersecret
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

Create the first OWNER in DB (via Prisma Studio) and set `role=OWNER`, `status=ACTIVE`. Password must be a bcrypt hash.
