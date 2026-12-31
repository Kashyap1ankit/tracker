# MCA-AI-2 Attendance Tracker

A personal React + TypeScript attendance tracker. It uses **browser localStorage only**—there is no backend, database, or authentication.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Create a GitHub repository and push this project.
2. In Vercel, select **Add New → Project** and import the repository.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. No environment variables are required.
7. Deploy.

## Data and privacy

- Attendance is saved in localStorage in the browser on the current device and browser profile.
- It does not sync between your laptop and phone, even if the app is deployed to the same Vercel URL.
- Clearing browser site data can delete attendance. Use **Settings → Export backup** regularly.
- To move data to another browser/device, export the JSON backup on the old device and import it on the new one.

## Included academic configuration

- Subjects: DS, Python, DBMS, OS, Adhoc, EAA Sports.
- Whole-day marking: each date is marked attended or missed; all scheduled sessions that day are counted together.
- 2-hour class/lab = 2 attendance units; 1-hour class/lab = 1 unit.
- Theory and lab attendance are combined subject-wise.
- Teaching dates: 4 Jan–24 Feb and 8 Mar–28 Apr 2027.
- Midsem exam period: 25 Feb–7 Mar 2027, excluded.
- Midsem break: 20–28 Mar 2027, excluded.
- Makeup classes on 29–30 Apr are not included because the exact makeup timetable is not known.

## Important

The included day-by-day plan is a suggested plan, not official attendance data. Mark what actually happened. If a class is cancelled, mark that date as **Cancelled/Holiday** so its units are removed from the denominator. If the institute adds or changes classes, edit the schedule in `src/data.ts`.
