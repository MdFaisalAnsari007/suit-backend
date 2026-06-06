/**
 * Vercel Serverless Entry Point
 *
 * This file is the handler that Vercel invokes for all requests matched
 * by the `/api/(.*)` route in the root vercel.json.
 * It simply imports and re-exports the configured Express app.
 */
import app from '../src/server';

export default app;
