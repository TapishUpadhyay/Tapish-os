import { google } from "googleapis";

function getOAuthClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    throw new Error(
      "Google Fit env vars missing. Run scripts/get-google-refresh-token.js and add the output to .env.local — see README.md."
    );
  }
  const client = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);
  client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
  return client;
}

export interface GoogleFitConnectionStatus {
  connected: boolean;
  configured: boolean;
  message: string;
}

/** Lightweight connectivity check for the dashboard's "Google Fit" status
 *  pill — exchanges the stored refresh token for an access token (cheap,
 *  no data pulled) instead of running a full aggregate query. Distinguishes
 *  "never configured" (env vars missing) from "configured but the token/API
 *  call is failing" so the UI can say something useful either way. */
export async function checkGoogleFitConnection(): Promise<GoogleFitConnectionStatus> {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    return {
      connected: false,
      configured: false,
      message: "Google Fit isn't set up yet — see README.md.",
    };
  }

  try {
    const client = getOAuthClient();
    const { token } = await client.getAccessToken();
    if (!token) {
      return {
        connected: false,
        configured: true,
        message: "Google rejected the refresh token — reconnect Google Fit.",
      };
    }
    return { connected: true, configured: true, message: "Google Fit is connected." };
  } catch (err) {
    return {
      connected: false,
      configured: true,
      message: err instanceof Error ? err.message : "Google Fit connection failed.",
    };
  }
}

export interface GoogleFitToday {
  steps: number;
  sleepHours: number;
  weightKg: number | null;
  caloriesKcal: number;
  waterLiters: number | null;
}

/** Pulls today's step count, last night's sleep, latest weight, calories burned, and water intake from Google Fit. */
export async function getTodayFromGoogleFit(): Promise<GoogleFitToday> {
  const auth = getOAuthClient();
  const fitness = google.fitness({ version: "v1", auth });

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const startMillis = `${startOfDay.getTime()}`;
  const endMillis = `${now.getTime()}`;
  const dayDurationMillis = `${24 * 60 * 60 * 1000}`;

  // Steps + calories + weight in one aggregate call (three data types,
  // Google buckets them into the same response).
  const aggregateRes = await fitness.users.dataset.aggregate({
    userId: "me",
    requestBody: {
      aggregateBy: [
        {
          dataTypeName: "com.google.step_count.delta",
          dataSourceId:
            "derived:com.google.step_count.delta:com.google.android.gms:estimated_steps",
        },
        { dataTypeName: "com.google.calories.expended" },
        { dataTypeName: "com.google.weight" },
        // Hydration requires the fitness.nutrition.read scope. If the
        // current refresh token doesn't have it yet, Google just omits
        // this bucket rather than erroring the whole request — handled
        // safely below either way.
        { dataTypeName: "com.google.hydration" },
      ],
      bucketByTime: { durationMillis: dayDurationMillis },
      startTimeMillis: startMillis,
      endTimeMillis: endMillis,
    },
  });

  const buckets = aggregateRes.data.bucket?.[0]?.dataset ?? [];
  // Buckets come back in the same order they were requested.
  const steps = buckets[0]?.point?.reduce((sum, p) => sum + (p.value?.[0]?.intVal ?? 0), 0) ?? 0;
  const caloriesKcal =
    buckets[1]?.point?.reduce((sum, p) => sum + (p.value?.[0]?.fpVal ?? 0), 0) ?? 0;

  // Weight: take the most recent point rather than summing (summing
  // multiple weigh-ins in a day would be meaningless).
  const weightPoints = buckets[2]?.point ?? [];
  const lastWeightPoint = weightPoints[weightPoints.length - 1];
  const weightKg = lastWeightPoint?.value?.[0]?.fpVal ?? null;

  // Hydration: liters logged today, if the scope is present.
  const waterPoints = buckets[3]?.point ?? [];
  const waterLiters =
    waterPoints.length > 0
      ? waterPoints.reduce((sum, p) => sum + (p.value?.[0]?.fpVal ?? 0), 0)
      : null;

  // Sleep: look back 24h for sleep-segment sessions, sum durations.
  const sleepWindowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const sleepRes = await fitness.users.sessions.list({
    userId: "me",
    startTime: sleepWindowStart.toISOString(),
    endTime: now.toISOString(),
    activityType: [72], // sleep
  });

  const sleepMillis = (sleepRes.data.session ?? []).reduce((sum, session) => {
    const start = Number(session.startTimeMillis ?? 0);
    const end = Number(session.endTimeMillis ?? 0);
    return sum + Math.max(0, end - start);
  }, 0);

  return {
    steps,
    sleepHours: Math.round((sleepMillis / (1000 * 60 * 60)) * 10) / 10,
    weightKg: weightKg !== null ? Math.round(weightKg * 10) / 10 : null,
    caloriesKcal: Math.round(caloriesKcal),
    waterLiters: waterLiters !== null ? Math.round(waterLiters * 10) / 10 : null,
  };
}
