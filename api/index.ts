// Vercel serverless function entry point.
// vercel.json rewrites every /api/* request to this function; the Express
// app itself still does its own internal routing (e.g. /api/auth/login),
// so no other code needs to change to know it's running on Vercel.
import { createApp } from '../server/app';

const app = createApp();

export default app;
