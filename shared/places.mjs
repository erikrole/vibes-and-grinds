import { hash, isContributor, isOwner, json } from './auth.mjs';

const WINDOW_SECONDS = 60;
const REQUEST_LIMIT = 30;

async function guard(request, env, value) {
  if (!(await isOwner(request, env)) && !(await isContributor(request, env))) {
    return json({ error: 'Sign in to search for places.' }, 401);
  }
  if (value.length < 3 || value.length > 200) {
    return json({ error: 'Enter between 3 and 200 characters.' }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const client = await hash(`places:${ip}`);
  const cutoff = now - WINDOW_SECONDS;
  const attempt = await env.DB.prepare(`INSERT INTO owner_login_attempts (client_hash, attempts, window_start)
    VALUES (?, 1, ?) ON CONFLICT(client_hash) DO UPDATE SET
    attempts = CASE WHEN window_start <= ? THEN 1 ELSE attempts + 1 END,
    window_start = CASE WHEN window_start <= ? THEN excluded.window_start ELSE window_start END
    RETURNING attempts, window_start`).bind(client, now, cutoff, cutoff).first();
  if (attempt.attempts > REQUEST_LIMIT) {
    return json({ error: 'Too many place searches. Try again shortly.' }, 429, {
      'Retry-After': String(attempt.window_start + WINDOW_SECONDS - now),
    });
  }
}

export async function placesAutocomplete({ request, env }) {
  const url = new URL(request.url);
  const input = (url.searchParams.get('input') || '').trim();
  const denied = await guard(request, env, input);
  if (denied) return denied;
  const apiKey = env.GOOGLE_MAPS_API_KEY || env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) return json({ error: 'Google Places is unavailable.' }, 503);

  try {
    const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
      },
      body: JSON.stringify({
        input,
        includedPrimaryTypes: ['cafe', 'coffee_shop', 'restaurant'],
      }),
    });

    if (!response.ok) return json({ error: 'Google Places is unavailable.' }, 502);

    const data = await response.json();
    const suggestions = (data.suggestions || [])
      .map((item) => {
        const prediction = item.placePrediction;
        if (!prediction?.placeId) return null;

        return {
          placeId: prediction.placeId,
          mainText: prediction.structuredFormat?.mainText?.text || prediction.text?.text || '',
          secondaryText: prediction.structuredFormat?.secondaryText?.text || '',
        };
      })
      .filter(Boolean);

    return json({ suggestions });
  } catch {
    return json({ error: 'Google Places is unavailable.' }, 502);
  }
}

export async function placesDetails({ request, env }) {
  const url = new URL(request.url);
  const placeId = (url.searchParams.get('placeId') || '').trim();
  const denied = await guard(request, env, placeId);
  if (denied) return denied;
  const apiKey = env.GOOGLE_MAPS_API_KEY || env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) return json({ error: 'Google Places is unavailable.' }, 503);

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'id,displayName,formattedAddress,location',
      },
    });

    if (!response.ok) return json({ error: 'Google Places is unavailable.' }, 502);

    const data = await response.json();

    return json({
      place: {
        name: data.displayName?.text || '',
        address: data.formattedAddress || '',
        place_id: data.id || placeId,
        lat: data.location?.latitude ?? '',
        lng: data.location?.longitude ?? '',
      },
    });
  } catch {
    return json({ error: 'Google Places is unavailable.' }, 502);
  }
}
