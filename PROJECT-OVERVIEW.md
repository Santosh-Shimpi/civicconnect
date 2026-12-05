# CivicConnect — Project overview

## Problem
Citizens may lack a single, transparent place to report potholes, garbage, streetlight failures, drainage problems, water leakage and other public infrastructure issues, then follow progress.

## Proposed solution
CivicConnect provides a citizen reporting experience and an administrator workspace. Reports receive reference numbers, can be categorized and mapped, and move through a controlled status lifecycle. The platform emphasizes Raichur district while exposing a Karnataka-wide district explorer.

## Main actors
- Citizen: submits and follows reports, supports public issues, and provides feedback.
- Administrator: reviews reports, assigns departments, updates status, manages areas and reviews analytics.

## Complaint lifecycle
Submitted → Under Review → Assigned → In Progress → Resolved. Rejected is a terminal alternative with a reason.

## Technology
Next.js App Router, React, TypeScript, Tailwind-ready custom CSS, Supabase PostgreSQL/Auth/Storage foundation, Leaflet, OpenStreetMap, Vercel and GitHub.

## Academic limitations
This is not an official municipal service, has no direct government integration, and does not dispatch emergency services. Demo records are illustrative. Production authentication and Supabase data integration are required before public multi-user use.
